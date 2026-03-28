'use client';

import { useEffect, useRef } from 'react';
import videojs from 'video.js';
import type Player from 'video.js/dist/types/player';
import 'video.js/dist/video-js.css';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  autoplay?: boolean;
  onReady?: (player: Player) => void;
  onEnded?: () => void;
}

export function VideoPlayer({
  src,
  poster,
  autoplay = true,
  onReady,
  onEnded,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);

  useEffect(() => {
    if (!videoRef.current) return;

    const videoElement = document.createElement('video-js');
    videoElement.classList.add('vjs-big-play-centered', 'vjs-fluid');
    videoRef.current.appendChild(videoElement);

    const player = videojs(videoElement, {
      autoplay,
      controls: true,
      responsive: true,
      fluid: true,
      playbackRates: [0.5, 1, 1.5, 2],
      sources: [
        {
          src,
          type: src.endsWith('.m3u8') ? 'application/x-mpegURL' : 'video/mp4',
        },
      ],
      poster,
      html5: {
        vhs: {
          overrideNative: true,
        },
        nativeAudioTracks: false,
        nativeVideoTracks: false,
      },
    });

    playerRef.current = player;

    player.ready(() => {
      console.log('Video player ready, source:', src);
      onReady?.(player);
    });

    player.on('ended', () => {
      onEnded?.();
    });

    player.on('error', () => {
      const error = player.error();
      console.error('Video player error:', error);
    });

    return () => {
      if (playerRef.current && !playerRef.current.isDisposed()) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, [src, poster, autoplay, onReady, onEnded]);

  useEffect(() => {
    const player = playerRef.current;
    if (player && !player.isDisposed()) {
      player.src({
        src,
        type: src.endsWith('.m3u8') ? 'application/x-mpegURL' : 'video/mp4',
      });
    }
  }, [src]);

  return (
    <div data-vjs-player className="video-player-wrapper">
      <div ref={videoRef} className="video-container" />
    </div>
  );
}
