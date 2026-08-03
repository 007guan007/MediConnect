import React, { useEffect, useRef, useState } from 'react';
import AgoraRTC from 'agora-rtc-sdk-ng';

function AgoraCallView({ appId, token, channel, uid: uidProp, role = 'participant', onLeave }) {
  const localContainerRef = useRef(null);
  const [client] = useState(() => AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' }));
  const localTracksRef = useRef({ videoTrack: null, audioTrack: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [callError, setCallError] = useState('');

  useEffect(() => {
    let mounted = true;
    const uid = uidProp === 0 || uidProp ? uidProp : undefined;

    async function join() {
      try {
        await client.join(appId, channel, token, uid);
        const [microphoneTrack, cameraTrack] = await AgoraRTC.createMicrophoneAndCameraTracks();
        localTracksRef.current.audioTrack = microphoneTrack;
        localTracksRef.current.videoTrack = cameraTrack;
        if (localContainerRef.current) {
          cameraTrack.play(localContainerRef.current);
        }
        await client.publish([microphoneTrack, cameraTrack]);
      } catch (err) {
        console.error('Agora join/publish error', err);
        if (mounted) setCallError(err?.message || '加入通话失败');
      }
    }
    join();

    const handleUserPublished = async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
        if (mediaType === 'video') {
          setRemoteUsers((prev) => {
            if (prev.find((p) => p.uid === user.uid)) return prev;
            return [...prev, user];
          });
        }
        if (mediaType === 'audio') {
          user.audioTrack && user.audioTrack.play();
        }
      } catch (e) {
        console.error('subscribe error', e);
      }
    };

    const handleUserUnpublished = (user, mediaType) => {
      if (mediaType === 'video') {
        try { user.videoTrack && user.videoTrack.stop(); } catch (e) {}
        setRemoteUsers((prev) => prev.filter((p) => p.uid !== user.uid));
      }
    };

    const handleUserLeft = (user) => {
      setRemoteUsers((prev) => prev.filter((p) => p.uid !== user.uid));
    };

    client.on('user-published', handleUserPublished);
    client.on('user-unpublished', handleUserUnpublished);
    client.on('user-left', handleUserLeft);

    return () => {
      mounted = false;
      client.off('user-published', handleUserPublished);
      client.off('user-unpublished', handleUserUnpublished);
      client.off('user-left', handleUserLeft);
      (async () => {
        try {
          if (localTracksRef.current.videoTrack) {
            localTracksRef.current.videoTrack.stop();
            localTracksRef.current.videoTrack.close();
          }
          if (localTracksRef.current.audioTrack) {
            localTracksRef.current.audioTrack.stop();
            localTracksRef.current.audioTrack.close();
          }
          await client.leave();
          setRemoteUsers([]);
        } catch (e) {
          // ignore
        }
      })();
    };
  }, [appId, token, channel, uidProp, client]);

  return (
    <div className="agora-call-view">
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div>
          <div style={{ width: 320, height: 240, background: '#000' }} ref={localContainerRef} />
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              onClick={async () => {
                try {
                  const t = localTracksRef.current.audioTrack;
                  if (t) {
                    const enabled = t.isEnabled ? t.isEnabled() : t.enabled;
                    await t.setEnabled(!enabled);
                  }
                } catch (e) { console.error(e); }
              }}
            >切换静音</button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const vt = localTracksRef.current.videoTrack;
                  if (vt) {
                    const enabled = vt.isEnabled ? vt.isEnabled() : true;
                    await vt.setEnabled(!enabled);
                  }
                } catch (e) { console.error(e); }
              }}
            >切换摄像头</button>
            <button
              type="button"
              onClick={async () => {
                try {
                  if (localTracksRef.current.videoTrack) localTracksRef.current.videoTrack.stop();
                  if (localTracksRef.current.audioTrack) localTracksRef.current.audioTrack.stop();
                  await client.leave();
                } catch (e) {}
                onLeave && onLeave();
              }}
            >挂断</button>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {remoteUsers.map((u) => (
            <div key={u.uid} style={{ width: 240, height: 180, background: '#000' }} ref={(el) => { if (el && u.videoTrack) { try { u.videoTrack.play(el); } catch (e) {} } }} />
          ))}
        </div>
      </div>
      {callError && <p style={{ marginTop: 8, color: '#ff4d4f' }}>{callError}</p>}
    </div>
  );
}

export default AgoraCallView;
