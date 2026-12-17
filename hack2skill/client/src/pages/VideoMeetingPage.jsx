import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createVideoSession, getSwap } from '../services/meeting.service';
import {
  buildJitsiOptions,
  getJitsiDomain,
  loadJitsiScript,
} from '../utils/jitsiConfig';

export default function VideoMeetingPage({ user }) {
  const { swapId } = useParams();
  const navigate = useNavigate();

  const meetingNode = useRef(null);
  const jitsiApi = useRef(null);

  const [swap, setSwap] = useState(null);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const startMeeting = useCallback(async () => {
    setState('loading');
    setError('');

    try {
      const [session, swapDetails] = await Promise.all([
        createVideoSession(swapId),
        getSwap(swapId),
      ]);

      setSwap(swapDetails);

      const domain = getJitsiDomain(session.domain);

      await loadJitsiScript(domain);

      if (!meetingNode.current || !window.JitsiMeetExternalAPI) {
        throw new Error('The video meeting could not be initialized.');
      }

      jitsiApi.current?.dispose();

      jitsiApi.current = new window.JitsiMeetExternalAPI(
        domain,
        buildJitsiOptions({
          domain,
          roomName: session.roomName,
          displayName: user?.name || 'SkillSwap member',
          parentNode: meetingNode.current,
        }),
      );

      jitsiApi.current.addEventListener('videoConferenceLeft', () => {
        navigate('/requests');
      });

      setState('ready');
    } catch (meetingError) {
      const status = meetingError.response?.status;

      setError(
        status === 403
          ? 'You are not a participant in this accepted swap.'
          : meetingError.response?.data?.message ||
              'Unable to start the video session.',
      );

      setState('error');
    }
  }, [navigate, swapId, user?.name]);

  useEffect(() => {
    startMeeting();

    return () => {
      jitsiApi.current?.dispose();
    };
  }, [startMeeting]);

  // Listen for browser fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener(
        'fullscreenchange',
        handleFullscreenChange,
      );
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!meetingNode.current) {
        return;
      }

      if (!document.fullscreenElement) {
        await meetingNode.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (fullscreenError) {
      console.error('Fullscreen error:', fullscreenError);
    }
  };

  const leave = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }

    jitsiApi.current?.dispose();
    navigate('/requests');
  };

  return (
    <main className="video-page">
      <Link className="back-link" to="/requests">
        ← Back to swap requests
      </Link>

      {swap && (
        <section className="video-heading">
          <div>
            <p className="eyebrow">SKILL SWAP SESSION</p>

            <h1>
              {swap.offeredSkill.name} ↔ {swap.requestedSkill.name}
            </h1>

            <p>
              {swap.fromUser.name} ↔ {swap.toUser.name}
            </p>
          </div>

          <span className="status ACCEPTED">
            ACCEPTED
          </span>
        </section>
      )}

      {state === 'loading' && (
        <div className="video-loading">
          <div className="spinner" />
          <p>Preparing your video session…</p>
        </div>
      )}

      {state === 'error' && (
        <div className="empty video-error">
          <p>{error}</p>

          <button onClick={startMeeting}>
            Try again
          </button>
        </div>
      )}

      <section className="video-meeting-wrapper">
        <div
          ref={meetingNode}
          className={`jitsi-container ${
            state === 'ready' ? 'visible' : ''
          }`}
        />

        {state === 'ready' && (
          <div className="video-controls">
            <button
              className="fullscreen-button"
              onClick={toggleFullscreen}
              type="button"
            >
              {isFullscreen ? '⛶ Exit Fullscreen' : '⛶ Fullscreen'}
            </button>

            <button
              className="ghost leave-session"
              onClick={leave}
              type="button"
            >
              Leave session
            </button>
          </div>
        )}
      </section>
    </main>
  );
}