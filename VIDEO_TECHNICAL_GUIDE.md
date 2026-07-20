# Video Technical Guide

A comprehensive guide to video processing, streaming, and delivery for web applications.

---

## Table of Contents

1. [Video Processing Overview](#video-processing-overview)
2. [FFmpeg — The Core Tool](#ffmpeg--the-core-tool)
3. [Video Formats & Codecs](#video-formats--codecs)
4. [Progressive Download vs Streaming](#progressive-download-vs-streaming)
5. [HLS (HTTP Live Streaming)](#hls-http-live-streaming)
6. [Thumbnail Extraction](#thumbnail-extraction)
7. [Background Processing Queue](#background-processing-queue)
8. [Video Player (Video.js)](#video-player-videojs)
9. [CDN (Content Delivery Network)](#cdn-content-delivery-network)
10. [Cost Breakdown](#cost-breakdown)
11. [Implementation Phases](#implementation-phases)

---

## Video Processing Overview

### What Happens When You Upload a Video?

When someone uploads a video file (like an MP4), it's just a raw file. To serve it properly on the web, several things need to happen:

```
Raw Video File (user uploads)
       │
       ▼
┌─────────────────────────────────────────┐
│           VIDEO PROCESSING              │
│                                         │
│  1. Validate (is it a real video?)      │
│  2. Extract metadata (duration, size)   │
│  3. Generate thumbnail (preview image)  │
│  4. Compress (reduce file size)         │
│  5. Transcode (convert to web format)   │
│  6. Create multiple qualities (optional)│
│  7. Create streaming format (optional)  │
│                                         │
└─────────────────────────────────────────┘
       │
       ▼
Processed files stored → Ready to serve
```

---

## FFmpeg — The Core Tool

### What is it?

FFmpeg is a **free, open-source command-line tool** that can do almost anything with video/audio files:

- Convert formats (MOV → MP4, AVI → WebM)
- Compress videos (reduce file size)
- Extract thumbnails (grab a frame as image)
- Change resolution (1080p → 720p → 480p)
- Create streaming formats (HLS, DASH)
- Cut, trim, merge videos
- Add watermarks
- And much more...

### Common FFmpeg Commands

```bash
# Convert video to MP4
ffmpeg -i input.mov output.mp4

# Extract thumbnail at 5 seconds
ffmpeg -i input.mp4 -ss 00:00:05 -frames:v 1 thumbnail.jpg

# Compress video (reduce quality/size)
# CRF: 0 = lossless, 23 = default, 28 = smaller file, 51 = worst quality
ffmpeg -i input.mp4 -crf 28 -preset fast output.mp4

# Create 720p version
ffmpeg -i input.mp4 -vf scale=1280:720 output_720p.mp4

# Get video information
ffprobe -v quiet -print_format json -show_format -show_streams input.mp4
```

### Why We Need FFmpeg

**Without FFmpeg:**
- User uploads a 500MB video → You store 500MB → User downloads 500MB to watch
- Slow loading, buffering, bad experience

**With FFmpeg:**
- User uploads 500MB → FFmpeg compresses to 100MB → Much faster to watch
- Also creates thumbnail for preview

### Cost

**FFmpeg itself is FREE.** But it needs a computer to run on:

| Where to Run | Cost | Pros | Cons |
|--------------|------|------|------|
| Local machine | Free | No cost | Manual, not scalable |
| Server (always on) | $5-20/month | Reliable | Paying even when idle |
| Serverless function | Pay per use | Only pay when processing | Timeout limits |

---

## Video Formats & Codecs

### The Problem

Not all browsers support all video formats:

| Format | Chrome | Firefox | Safari | Edge |
|--------|--------|---------|--------|------|
| MP4 (H.264) | ✅ | ✅ | ✅ | ✅ |
| WebM (VP9) | ✅ | ✅ | ❌ | ✅ |
| MOV | ❌ | ❌ | ✅ | ❌ |
| AVI | ❌ | ❌ | ❌ | ❌ |

### The Solution

Always convert to **MP4 with H.264 codec** — works everywhere.

```bash
ffmpeg -i input.mov -c:v libx264 -c:a aac output.mp4
```

### Understanding Codecs

- **Container** (MP4, WebM, MOV): The "box" that holds video and audio
- **Video Codec** (H.264, VP9, AV1): How video is compressed
- **Audio Codec** (AAC, MP3, Opus): How audio is compressed

**Best combination for web:** MP4 container + H.264 video + AAC audio

---

## Progressive Download vs Streaming

### Progressive Download (Simple Approach)

```
User clicks play
       │
       ▼
Browser downloads entire video file
       │
       ▼
Starts playing (after some buffering)
```

**How it works:**
- Video is a single MP4 file
- Browser downloads from start to end
- Can start playing before fully downloaded
- Seeking (jumping to middle) can be slow

**Pros:**
- Simple — just upload MP4 and link to it
- No special processing needed

**Cons:**
- Large files = long initial buffer
- Seeking is slow (needs to download up to that point)
- No quality adaptation (stuck with one quality)
- Wastes bandwidth if user leaves early

### Streaming (HLS/DASH)

```
User clicks play
       │
       ▼
Browser downloads small playlist file (.m3u8)
       │
       ▼
Downloads only small chunks (2-10 seconds each)
       │
       ▼
Plays immediately, downloads next chunks in background
```

**This is what YouTube, Netflix, etc. use.**

---

## HLS (HTTP Live Streaming)

### What is HLS?

HLS is a streaming protocol created by Apple. Instead of one big file, your video becomes:

```
video/
├── master.m3u8          # Master playlist (points to quality options)
├── 1080p/
│   ├── playlist.m3u8    # Playlist for 1080p
│   ├── segment_001.ts   # First 6 seconds
│   ├── segment_002.ts   # Next 6 seconds
│   ├── segment_003.ts   # ...
│   └── ...
├── 720p/
│   ├── playlist.m3u8
│   ├── segment_001.ts
│   └── ...
└── 480p/
    ├── playlist.m3u8
    ├── segment_001.ts
    └── ...
```

### The .m3u8 Playlist File (Master)

```m3u8
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080
1080p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720
720p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1000000,RESOLUTION=854x480
480p/playlist.m3u8
```

This tells the player: "Here are your quality options, pick based on bandwidth."

### The .m3u8 Playlist File (Quality-specific)

```m3u8
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:6
#EXT-X-MEDIA-SEQUENCE:0
#EXTINF:6.000,
segment_001.ts
#EXTINF:6.000,
segment_002.ts
#EXTINF:6.000,
segment_003.ts
#EXT-X-ENDLIST
```

### The .ts Segment Files

Each `.ts` file is a small chunk of video (typically 2-10 seconds). The player:

1. Downloads the master playlist
2. Selects quality based on bandwidth
3. Downloads first segment
4. Starts playing immediately
5. Downloads next segments in background
6. Switches quality if bandwidth changes

### How to Create HLS with FFmpeg

**Single quality HLS:**

```bash
ffmpeg -i input.mp4 \
  -c:v libx264 -c:a aac \
  -hls_time 6 \
  -hls_playlist_type vod \
  -hls_segment_filename "segment_%03d.ts" \
  playlist.m3u8
```

**Multiple qualities (adaptive streaming):**

```bash
ffmpeg -i input.mp4 \
  -filter:v:0 scale=1920:1080 -c:v:0 libx264 -b:v:0 5000k \
  -filter:v:1 scale=1280:720 -c:v:1 libx264 -b:v:1 2500k \
  -filter:v:2 scale=854:480 -c:v:2 libx264 -b:v:2 1000k \
  -c:a aac -b:a 128k \
  -f hls -hls_time 6 -hls_playlist_type vod \
  -master_pl_name master.m3u8 \
  -var_stream_map "v:0,a:0 v:1,a:0 v:2,a:0" \
  stream_%v/playlist.m3u8
```

### HLS Benefits

| Benefit | Explanation |
|---------|-------------|
| Instant playback | Only downloads first chunk before playing |
| Adaptive quality | Switches quality based on network speed |
| Efficient seeking | Can jump to any segment directly |
| Bandwidth savings | User only downloads what they watch |
| Resume support | Easy to resume from where left off |

### HLS Storage Implications

| Original | Single Quality HLS | Multi-Quality HLS (3) |
|----------|-------------------|----------------------|
| 100 MB | ~110 MB | ~250-300 MB |

More files = more storage, but better user experience.

---

## Thumbnail Extraction

### What is it?

Grabbing a single frame from the video to use as a preview image.

### Basic Thumbnail Extraction

```bash
# Extract frame at 5 seconds
ffmpeg -i input.mp4 -ss 00:00:05 -frames:v 1 thumbnail.jpg

# Extract frame at specific frame number (frame 100)
ffmpeg -i input.mp4 -vf "select=eq(n\,100)" -frames:v 1 thumbnail.jpg

# Extract frame at 25% of video duration (requires knowing duration first)
ffmpeg -i input.mp4 -ss 00:00:15 -frames:v 1 -q:v 2 thumbnail.jpg
```

### Why We Need Thumbnails

- Pinterest-style grid needs images
- Users see what the video is about before clicking
- Faster page load (images load faster than video previews)
- Better SEO (images can be indexed)

### Advanced: Thumbnail Sprites (for scrubbing)

YouTube shows preview thumbnails when you hover over the timeline:

```
┌─────────────────────────────────────┐
│ [▶]   advancement bar               │
│         ↑                           │
│    ┌─────────┐                      │
│    │ preview │  ← thumbnail at      │
│    │  image  │    that timestamp    │
│    └─────────┘                      │
└─────────────────────────────────────┘
```

This requires generating many thumbnails (every few seconds) and combining into a sprite sheet.

```bash
# Generate thumbnail every 5 seconds
ffmpeg -i input.mp4 -vf "fps=1/5,scale=160:90" thumb_%03d.jpg

# Then combine into sprite sheet using ImageMagick
montage thumb_*.jpg -tile 10x -geometry 160x90+0+0 sprite.jpg
```

**For MVP:** Just one thumbnail per video is sufficient.

---

## Background Processing Queue

### The Problem

Video processing is SLOW:

| Video Length | Processing Time |
|--------------|-----------------|
| 30 seconds | 15-30 seconds |
| 1 minute | 30-60 seconds |
| 5 minutes | 2-5 minutes |

User uploads → waits... waits... waits... → timeout error (or frustrated user)

### The Solution: Background Jobs

```
User uploads video
       │
       ▼
Server receives file, saves to temp storage
       │
       ▼
Creates a "job" in the queue: "Process video X"
       │
       ▼
Returns immediately: "Upload successful! Processing..."
       │
       ▼
Background worker picks up the job
       │
       ▼
Processes video (can take minutes)
       │
       ▼
Updates database: "Video ready!"
       │
       ▼
(Optional) Notifies admin: "Your video is live"
```

### Queue Technologies

| Technology | Type | Cost | Complexity |
|------------|------|------|------------|
| **BullMQ** (Redis-based) | Self-hosted | Free (need Redis ~$5/mo) | Medium |
| **Inngest** | Managed | Free tier, then $20+/mo | Low |
| **Trigger.dev** | Managed | Free tier available | Low |
| **AWS SQS + Lambda** | Managed | Pay per use | Medium |
| **Simple polling** | DIY | Free | Low |

### Simple Approach (No Queue)

For starting out, you can use a simpler pattern:

```javascript
// 1. Upload endpoint - save and return immediately
app.post('/upload', async (req, res) => {
  const videoId = saveToTempStorage(req.file);
  await db.video.create({ id: videoId, status: 'processing' });
  
  // Trigger processing without waiting
  processVideoInBackground(videoId);
  
  return res.json({ id: videoId, status: 'processing' });
});

// 2. Background function (runs separately)
async function processVideoInBackground(videoId) {
  try {
    await compressVideo(videoId);
    await generateThumbnail(videoId);
    await generateHLS(videoId);
    await uploadToR2(videoId);
    await db.video.update({ id: videoId, status: 'ready' });
  } catch (error) {
    await db.video.update({ id: videoId, status: 'failed' });
  }
}
```

---

## Video Player (Video.js)

### What is it?

A JavaScript library that creates a video player in the browser.

### Why Not Just Use `<video>` Tag?

The native HTML5 video tag works but has limitations:

| Feature | Native `<video>` | Video.js |
|---------|------------------|----------|
| HLS support | Safari only | All browsers |
| Customizable UI | Limited | Full control |
| Quality selector | No | Plugin available |
| Keyboard shortcuts | Basic | Comprehensive |
| Plugins ecosystem | None | Extensive |

### Basic Video.js Setup

```html
<!-- Include CSS -->
<link href="https://vjs.zencdn.net/8.5.2/video-js.css" rel="stylesheet" />

<!-- Video element -->
<video
  id="my-video"
  class="video-js"
  controls
  preload="auto"
  width="640"
  height="264"
  poster="thumbnail.jpg"
>
  <source src="video.mp4" type="video/mp4" />
</video>

<!-- Include JS -->
<script src="https://vjs.zencdn.net/8.5.2/video.min.js"></script>
```

### Video.js with HLS (React/Next.js)

```javascript
import { useEffect, useRef } from 'react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';

export default function VideoPlayer({ src, poster }) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);

  useEffect(() => {
    if (!playerRef.current) {
      playerRef.current = videojs(videoRef.current, {
        controls: true,
        autoplay: false,
        preload: 'auto',
        fluid: true,
        sources: [{
          src: src,
          type: 'application/x-mpegURL' // HLS
        }],
        poster: poster
      });
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, [src, poster]);

  return (
    <div data-vjs-player>
      <video ref={videoRef} className="video-js vjs-big-play-centered" />
    </div>
  );
}
```

### Useful Video.js Plugins

| Plugin | Purpose |
|--------|---------|
| videojs-http-streaming | HLS/DASH support (built-in now) |
| videojs-contrib-quality-levels | Quality selector |
| videojs-hotkeys | Keyboard shortcuts |
| videojs-landscape-fullscreen | Mobile fullscreen |

---

## CDN (Content Delivery Network)

### What is it?

A network of servers around the world that cache your content closer to users.

```
Without CDN:
User in India → Request travels to US server → 200ms latency

With CDN:
User in India → Request served from India edge server → 20ms latency
```

### How CDN Works for Videos

1. First request: CDN fetches from origin (R2), caches it
2. Subsequent requests: Served directly from edge (fast)
3. Cache expires: CDN fetches fresh copy

### Cloudflare R2 + CDN

When using Cloudflare R2:
- Videos are automatically served through Cloudflare's CDN
- No extra configuration needed
- No extra cost (egress is free)

This is one of the main reasons we chose R2 over AWS S3.

---

## Cost Breakdown

### Component Costs

| Component | What it is | Cost |
|-----------|-----------|------|
| **FFmpeg** | Video processing tool | FREE (open source) |
| **Compute for FFmpeg** | Server to run FFmpeg | $5-20/month |
| **HLS Generation** | Creating streaming format | Just FFmpeg time |
| **Storage (R2)** | Storing video files | $0.015/GB/month |
| **Bandwidth (R2)** | Delivering videos | FREE |
| **Video.js** | Video player | FREE |
| **Thumbnails** | Preview images | Just FFmpeg time |
| **Background Queue** | Async processing | $0-20/month |

### Storage Estimates

| Video Length | Original | Compressed | HLS (single) | HLS (3 qualities) |
|--------------|----------|------------|--------------|-------------------|
| 30 seconds | ~50 MB | ~15 MB | ~20 MB | ~50 MB |
| 1 minute | ~100 MB | ~30 MB | ~35 MB | ~100 MB |
| 2 minutes | ~200 MB | ~60 MB | ~70 MB | ~200 MB |
| 5 minutes | ~500 MB | ~150 MB | ~175 MB | ~500 MB |

### Monthly Cost by Scale

| Scale | Videos | Storage | R2 Cost | Processing | Total |
|-------|--------|---------|---------|------------|-------|
| Small | 100 | ~5 GB | ~$0.10 | $5 | ~$5-10 |
| Medium | 500 | ~25 GB | ~$0.40 | $10 | ~$15-20 |
| Large | 2000 | ~100 GB | ~$1.50 | $20 | ~$30-50 |

---

## Implementation Phases

### Phase 1: Minimum Viable (Get it Working)

```
┌─────────────────────────────────────────────────────────┐
│                    SIMPLE START                         │
│                                                         │
│  Upload MP4 → Compress → Extract Thumbnail → Store      │
│                                                         │
│  - Single quality (whatever user uploads)               │
│  - Progressive download (not HLS)                       │
│  - One thumbnail per video                              │
│  - Synchronous processing (wait for it)                 │
│                                                         │
│  Cost: ~$5/month                                        │
└─────────────────────────────────────────────────────────┘
```

### Phase 2: Recommended Start

```
┌─────────────────────────────────────────────────────────┐
│                  RECOMMENDED START                      │
│                                                         │
│  Upload → Compress → Single HLS quality → Thumbnail     │
│                                                         │
│  - Single quality HLS (chunked delivery)                │
│  - Background processing (non-blocking uploads)         │
│  - One thumbnail per video                              │
│                                                         │
│  Cost: ~$10-15/month                                    │
└─────────────────────────────────────────────────────────┘
```

### Phase 3: Full Setup

```
┌─────────────────────────────────────────────────────────┐
│                    FULL SETUP                           │
│                                                         │
│  Upload → Multiple qualities → HLS → Thumbnails         │
│                                                         │
│  - 480p, 720p, 1080p adaptive streaming                 │
│  - Background queue with retries                        │
│  - Thumbnail sprites for scrubbing                      │
│  - Video analytics                                      │
│                                                         │
│  Cost: ~$30-50/month                                    │
└─────────────────────────────────────────────────────────┘
```

---

## Quick Reference Commands

### FFmpeg Cheat Sheet

```bash
# Get video info
ffprobe -v quiet -print_format json -show_format -show_streams input.mp4

# Compress video
ffmpeg -i input.mp4 -c:v libx264 -crf 23 -c:a aac -b:a 128k output.mp4

# Extract thumbnail at 5 seconds
ffmpeg -i input.mp4 -ss 00:00:05 -frames:v 1 -q:v 2 thumbnail.jpg

# Create single quality HLS
ffmpeg -i input.mp4 \
  -c:v libx264 -c:a aac \
  -hls_time 6 \
  -hls_playlist_type vod \
  -hls_segment_filename "segments/seg_%03d.ts" \
  playlist.m3u8

# Create multi-quality HLS
ffmpeg -i input.mp4 \
  -filter:v:0 scale=1920:1080 -c:v:0 libx264 -b:v:0 5000k \
  -filter:v:1 scale=1280:720 -c:v:1 libx264 -b:v:1 2500k \
  -filter:v:2 scale=854:480 -c:v:2 libx264 -b:v:2 1000k \
  -c:a aac -b:a 128k \
  -f hls -hls_time 6 -hls_playlist_type vod \
  -master_pl_name master.m3u8 \
  -var_stream_map "v:0,a:0 v:1,a:0 v:2,a:0" \
  stream_%v/playlist.m3u8
```

---

*Document created: March 26, 2026*
