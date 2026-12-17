import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ok, fail } from '../utils/api.js';

const tokenFor = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

export const register = async (req, res) => {
	const { name, email, password, location = '', profilePhoto = '', userType = 'STUDENT', occupation = '' } = req.body;
	if (!name || !email || !password || password.length < 6) throw fail('Name, valid email and a 6 character password are required');
	if (!['STUDENT', 'FACULTY', 'OTHER'].includes(userType)) throw fail('Choose Student, Faculty, or Other');
	if (userType === 'OTHER' && !occupation.trim()) throw fail('Enter your occupation');
	if (profilePhoto && (!/^data:image\/(jpeg|png|webp);base64,/.test(profilePhoto) || profilePhoto.length > 2800000)) throw fail('Profile photo must be a JPG, PNG, or WEBP image under 2 MB');
	if (await User.exists({ email: email.toLowerCase() })) throw fail('Email is already registered', 409);
	const user = await User.create({ name, email, password, location, profilePhoto, userType, occupation: userType === 'OTHER' ? occupation : '' });
	ok(res, { user, token: tokenFor(user) }, 'Registration successful', 201);
};

export const login = async (req, res) => {
	const { email, password } = req.body;
	const user = await User.findOne({ email: email?.toLowerCase() }).select('+password');
	if (!user || !(await user.comparePassword(password || ''))) throw fail('Invalid email or password', 401);
	if (user.isBanned) throw fail('This account has been banned', 403);
	user.password = undefined;
	ok(res, { user, token: tokenFor(user) }, 'Login successful');
};

export const me = async (req, res) => ok(res, { user: req.user });
export const logout = async (req, res) => ok(res, {}, 'Logged out');
