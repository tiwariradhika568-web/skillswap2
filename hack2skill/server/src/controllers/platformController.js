import User from "../models/User.js";
import Skill from "../models/Skill.js";
import Offered from "../models/UserSkillOffered.js";
import Required from "../models/UserSkillRequired.js";
import Availability from "../models/Availability.js";
import SwapRequest from "../models/SwapRequest.js";
import Rating from "../models/Rating.js";
import { ok, fail } from "../utils/api.js";
import { prepareVideoSession } from "../services/videoSessionService.js";
const profile = async (id) => {
  const user = await User.findById(id);
  if (!user) throw fail("User not found", 404);
  const [offered, required, availability, ratings] = await Promise.all([
    Offered.find({ user: id }).populate("skill"),
    Required.find({ user: id }).populate("skill"),
    Availability.find({ user: id }),
    Rating.find({ toUser: id }).populate("fromUser", "name profilePhoto"),
  ]);
  const average = ratings.length
    ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
    : 0;
  return {
    user,
    offered,
    required,
    availability,
    ratings,
    averageRating: Math.round(average * 10) / 10,
    ratingCount: ratings.length,
  };
};
export const listUsers = async (req, res) => {
  const { search = "", availability = "", page = 1, limit = 9 } = req.query;
  const ids = search
    ? await Promise.all([
        Offered.find().populate({
          path: "skill",
          match: { name: new RegExp(search, "i") },
        }),
        Required.find().populate({
          path: "skill",
          match: { name: new RegExp(search, "i") },
        }),
      ]).then((groups) =>
        groups
          .flat()
          .filter((x) => x.skill)
          .map((x) => x.user),
      )
    : null;
  let query = { isPublic: true, isBanned: false };
  if (ids) query._id = { $in: ids };
  if (availability) {
    const records = await Availability.find(
      availability === "ONLINE" || availability === "OFFLINE"
        ? { mode: availability }
        : { day: availability },
    );
    query._id = { $in: records.map((x) => x.user) };
  }
  const total = await User.countDocuments(query);
  const users = await User.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));
  const data = await Promise.all(users.map((u) => profile(u._id)));
  ok(res, {
    users: data,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
};
export const getUser = async (req, res) => {
  const data = await profile(req.params.id);
  if (!data.user.isPublic && String(req.user?._id) !== String(data.user._id))
    throw fail("This profile is private", 403);
  ok(res, data);
};
export const updateUser = async (req, res) => {
  if (String(req.user._id) !== req.params.id)
    throw fail("You can only edit your profile", 403);
  if (req.body.profilePhoto && (!/^data:image\/(jpeg|png|webp);base64,/.test(req.body.profilePhoto) || req.body.profilePhoto.length > 2800000))
    throw fail("Profile photo must be a JPG, PNG, or WEBP image under 2 MB");
  const allowed = ["name", "location", "profilePhoto", "isPublic", "userType", "occupation"];
  allowed.forEach((k) => {
    if (k in req.body) req.user[k] = req.body[k];
  });
  if (!['STUDENT', 'FACULTY', 'OTHER'].includes(req.user.userType))
    throw fail("Choose Student, Faculty, or Other");
  if (req.user.userType === 'OTHER' && !req.user.occupation?.trim())
    throw fail("Enter your occupation");
  if (req.user.userType !== 'OTHER') req.user.occupation = '';
  await req.user.save();
  ok(res, { user: req.user }, "Profile updated");
};
export const listSkills = async (req, res) =>
  ok(res, { skills: await Skill.find().sort("name") });
export const createSkill = async (req, res) => {
  const name = req.body.name?.trim();
  if (!name) throw fail("Skill name is required");
  const skill = await Skill.findOneAndUpdate(
    { name: new RegExp(`^${name}$`, "i") },
    { $setOnInsert: { name, description: req.body.description || "" } },
    { new: true, upsert: true },
  );
  ok(res, { skill }, "Skill saved", 201);
};
const ownership = (req, id) => {
  if (String(req.user._id) !== id)
    throw fail("You can only modify your own profile", 403);
};
export const listRelations = (Model, key) => async (req, res) =>
  ok(res, {
    [key]: await Model.find({ user: req.params.id }).populate("skill"),
  });
export const addRelation = (Model, key) => async (req, res) => {
  ownership(req, req.params.id);
  if (!(await Skill.exists({ _id: req.body.skillId })))
    throw fail("Skill not found", 404);
  const relation = await Model.create({
    user: req.user._id,
    skill: req.body.skillId,
    description: req.body.description || "",
    experience: req.body.experience,
  });
  ok(res, { [key]: relation }, "Skill added", 201);
};
export const removeRelation = (Model) => async (req, res) => {
  ownership(req, req.params.id);
  const item = await Model.findOneAndDelete({
    user: req.user._id,
    skill: req.params.skillId,
  });
  if (!item) throw fail("Skill relation not found", 404);
  ok(res, {}, "Skill removed");
};
export const listAvailability = async (req, res) =>
  ok(res, { availability: await Availability.find({ user: req.params.id }) });
export const addAvailability = async (req, res) => {
  ownership(req, req.params.id);
  const a = await Availability.create({ user: req.user._id, ...req.body });
  ok(res, { availability: a }, "Availability added", 201);
};
export const saveAvailability = async (req, res) => {
  ownership(req, req.params.id);
  const { days, allDay = false, startTime = '', endTime = '', mode = 'ONLINE' } = req.body;
  const allowedDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const selectedDays = [...new Set(Array.isArray(days) ? days : [])];
  if (!selectedDays.length || selectedDays.some((day) => !allowedDays.includes(day)))
    throw fail('Select at least one valid availability day');
  if (!['ONLINE', 'OFFLINE'].includes(mode)) throw fail('Choose online or in-person availability');
  if (!allDay && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) || startTime >= endTime))
    throw fail('Choose a valid start and end time');

  const userId = req.user._id;
  const values = { allDay, startTime: allDay ? '' : startTime, endTime: allDay ? '' : endTime, mode };
  await Availability.bulkWrite(selectedDays.map((day) => ({
    updateOne: {
      filter: { user: userId, day },
      update: { $set: values, $setOnInsert: { user: userId, day } },
      upsert: true,
    },
  })));
  await Availability.deleteMany({ user: userId, day: { $nin: selectedDays } });
  ok(res, { availability: await Availability.find({ user: userId }) }, 'Availability saved');
};
export const updateAvailability = async (req, res) => {
  const a = await Availability.findById(req.params.id);
  if (!a) throw fail("Availability not found", 404);
  ownership(req, String(a.user));
  Object.assign(a, req.body);
  await a.save();
  ok(res, { availability: a }, "Availability updated");
};
export const deleteAvailability = async (req, res) => {
  const a = await Availability.findById(req.params.id);
  if (!a) throw fail("Availability not found", 404);
  ownership(req, String(a.user));
  await a.deleteOne();
  ok(res, {}, "Availability removed");
};
const populated = (q) =>
  q
    .populate("fromUser", "name location profilePhoto")
    .populate("toUser", "name location profilePhoto")
    .populate("offeredSkill requestedSkill");
export const createSwap = async (req, res) => {
  const { toUser, offeredSkill, requestedSkill, message = "" } = req.body;
  if (String(req.user._id) === toUser)
    throw fail("You cannot request a swap with yourself");
  const target = await User.findById(toUser);
  if (!target || target.isBanned || !target.isPublic)
    throw fail("Target user is unavailable", 404);
  if (!(await Offered.exists({ user: req.user._id, skill: offeredSkill })))
    throw fail("Choose one of your offered skills");
  if (!(await Required.exists({ user: target._id, skill: requestedSkill })))
    throw fail("Choose a skill the recipient wants");
  const swap = await SwapRequest.create({
    fromUser: req.user._id,
    toUser,
    offeredSkill,
    requestedSkill,
    message,
  });
  ok(
    res,
    { swap: await populated(SwapRequest.findById(swap._id)) },
    "Swap request sent",
    201,
  );
};
export const listSwaps = async (req, res) => {
  const { status } = req.query;
  const query = { $or: [{ fromUser: req.user._id }, { toUser: req.user._id }] };
  if (status) query.status = status;
  ok(res, {
    swaps: await populated(SwapRequest.find(query).sort("-createdAt")),
  });
};
export const getSwap = async (req, res) => {
  const swap = await populated(SwapRequest.findById(req.params.id));
  if (!swap) throw fail("Swap request not found", 404);
  if (
    ![String(swap.fromUser._id), String(swap.toUser._id)].includes(
      String(req.user._id),
    )
  )
    throw fail("Not authorized", 403);
  ok(res, { swap });
};
export const transition = (action) => async (req, res) => {
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) throw fail("Swap request not found", 404);
  const me = String(req.user._id),
    sender = String(swap.fromUser),
    recipient = String(swap.toUser);
  const valid = {
    accept: swap.status === "PENDING" && me === recipient,
    reject: swap.status === "PENDING" && me === recipient,
    cancel: swap.status === "PENDING" && me === sender,
    complete: swap.status === "ACCEPTED" && [sender, recipient].includes(me),
  };
  if (!valid[action])
    throw fail("Invalid status transition or permission", 403);
  swap.status = {
    accept: "ACCEPTED",
    reject: "REJECTED",
    cancel: "CANCELLED",
    complete: "COMPLETED",
  }[action];
  if (action === "accept") swap.acceptedAt = new Date();
  if (action === "complete") swap.completedAt = new Date();
  await swap.save();
  ok(
    res,
    { swap: await populated(SwapRequest.findById(swap._id)) },
    `Request ${swap.status.toLowerCase()}`,
  );
};
export const rateSwap = async (req, res) => {
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap || swap.status !== "COMPLETED")
    throw fail("Only completed swaps can be rated");
  const from = String(req.user._id);
  if (![String(swap.fromUser), String(swap.toUser)].includes(from))
    throw fail("Not authorized", 403);
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    throw fail("Rating must be 1 through 5");
  const toUser = from === String(swap.fromUser) ? swap.toUser : swap.fromUser;
  const result = await Rating.create({
    request: swap._id,
    fromUser,
    toUser,
    rating,
    review: req.body.review || "",
  });
  ok(res, { rating: result }, "Thanks for your feedback", 201);
};
export const getRatings = async (req, res) =>
  ok(res, {
    ratings: await Rating.find({ toUser: req.params.id })
      .populate("fromUser", "name profilePhoto")
      .sort("-createdAt"),
  });
export const adminUsers = async (req, res) =>
  ok(res, { users: await User.find().sort("-createdAt") });
export const banUser = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBanned: Boolean(req.body.isBanned) },
    { new: true },
  );
  if (!user) throw fail("User not found", 404);
  ok(res, { user }, user.isBanned ? "User banned" : "User reinstated");
};
export const adminSwaps = async (req, res) =>
  ok(res, { swaps: await populated(SwapRequest.find().sort("-createdAt")) });

export const updateMeeting = async (req, res) => {
  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) throw fail("Swap request not found", 404);

  const isParticipant = [String(swap.fromUser), String(swap.toUser)].includes(
    String(req.user._id),
  );
  if (!isParticipant) throw fail("Not authorized", 403);
  if (swap.status !== "ACCEPTED") {
    throw fail("Meeting details can only be added to an accepted swap", 409);
  }

  const { scheduledFor, mode, platform = "", location = "", notes = "" } = req.body;
  if (!scheduledFor || Number.isNaN(Date.parse(scheduledFor))) {
    throw fail("Choose a valid meeting date and time");
  }
  if (!['ONLINE', 'OFFLINE'].includes(mode)) {
    throw fail("Meeting mode must be online or offline");
  }
  if (mode === 'ONLINE' && !platform.trim()) {
    throw fail("Choose an online platform");
  }
  if (mode === 'OFFLINE' && !location.trim()) {
    throw fail("Add a meeting location");
  }

  swap.meeting = {
    ...(swap.meeting?.toObject?.() || swap.meeting || {}),
    scheduledFor: new Date(scheduledFor),
    mode,
    platform: mode === 'ONLINE' ? platform.trim() : '',
    location: mode === 'OFFLINE' ? location.trim() : '',
    notes: notes.trim(),
    updatedBy: req.user._id,
    updatedAt: new Date(),
  };
  await swap.save();
  ok(res, { swap: await populated(SwapRequest.findById(swap._id)) }, "Meeting details saved");
};

export const createVideoSession = async (req, res) => {
  const meeting = await prepareVideoSession(req.params.id, req.user._id);
  ok(
    res,
    { roomName: meeting.roomName, domain: process.env.JITSI_DOMAIN || 'meet.jit.si' },
    'Video session ready',
  );
};
