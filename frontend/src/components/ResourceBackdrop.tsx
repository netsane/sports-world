import React, { useState } from 'react';
import { isDirectVideoUrl } from '../lib/sportResources';

export function ResourceBackdrop({
  image,
  video,
  crestLeft,
  crestRight,
  primaryColor = '#09192f',
  secondaryColor = '#0284c7',
  variant = 'card',
}: {
  image?: string | null;
  video?: string | null;
  crestLeft?: string | null;
  crestRight?: string | null;
  primaryColor?: string;
  secondaryColor?: string;
  variant?: 'global' | 'card' | 'tile';
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const showVideo = Boolean(video && isDirectVideoUrl(video) && !videoFailed);
  const showImage = Boolean(image && !imgFailed);

  return (
    <div
      className={`resource-backdrop resource-backdrop--${variant}`}
      aria-hidden="true"
      style={{
        backgroundImage: `linear-gradient(135deg, ${primaryColor}d9 0%, #071324cc 52%, ${secondaryColor}c8 100%)`,
      }}
    >
      {showImage && (
        <img
          src={image!}
          alt=""
          className="resource-backdrop-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      )}
      {showVideo && (
        <video
          src={video!}
          className="resource-backdrop-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={showImage ? image! : undefined}
          onError={() => setVideoFailed(true)}
        />
      )}
      {(crestLeft || crestRight) && (
        <div className="resource-backdrop-crests">
          {crestLeft ? <img src={crestLeft} alt="" className="club-watermark left" /> : null}
          {crestRight ? <img src={crestRight} alt="" className="club-watermark right" /> : null}
        </div>
      )}
      <div className="resource-backdrop-scrim" />
    </div>
  );
}
