# Shared service fixtures

## `fixture-rgb-3s.mp4`

The video every `mobile_fixture` playback link serves.

- 8,814 bytes, SHA-256 `93bec4779fba6a3de87511980633d8bc5b7b1941ce08b5cf70de70471cd1c97e`.
- H.264, 854x480, 30 fps, 3.000 s, no audio, no metadata tags beyond the encoder's own settings string.
- Red from 0 to 1 s, lime green from 1 to 2 s, blue from 2 to 3 s, each with a white circle centred at (427,240), of radius 30, 60 and 100.

The `moov` box comes after `mdat`, on purpose. A browser must then make a range request for the end of the file before it can play, so playing the clip exercises the route's 206 responses.

### How it was made

It was generated locally with ffmpeg 9.0.2 (gyan.dev full build), using:

```
ffmpeg -y -filter_complex "color=c=red:s=854x480:r=30:d=1,format=yuv444p,geq=lum='if(lte(hypot(X-427,Y-240),30),235,lum(X,Y))':cb='if(lte(hypot(X-427,Y-240),30),128,cb(X,Y))':cr='if(lte(hypot(X-427,Y-240),30),128,cr(X,Y))'[a];color=c=lime:s=854x480:r=30:d=1,format=yuv444p,geq=lum='if(lte(hypot(X-427,Y-240),60),235,lum(X,Y))':cb='if(lte(hypot(X-427,Y-240),60),128,cb(X,Y))':cr='if(lte(hypot(X-427,Y-240),60),128,cr(X,Y))'[b];color=c=blue:s=854x480:r=30:d=1,format=yuv444p,geq=lum='if(lte(hypot(X-427,Y-240),100),235,lum(X,Y))':cb='if(lte(hypot(X-427,Y-240),100),128,cb(X,Y))':cr='if(lte(hypot(X-427,Y-240),100),128,cr(X,Y))'[c];[a][b][c]concat=n=3:v=1:a=0,format=yuv420p[v]" -map "[v]" -c:v libx264 -preset veryslow -crf 30 -tune stillimage -map_metadata -1 -fflags +bitexact -flags:v +bitexact -an fixture-rgb-3s.mp4
```

Other ffmpeg or x264 versions may produce different bytes. The committed file, with the hash above that a unit test pins, is the source of truth; the command records how it was made.

### Checking it by eye

Frames at 0.5, 1.5 and 2.5 s show red, green and blue, with a white circle that grows each second. For example:

```
ffmpeg -ss 0.5 -i fixture-rgb-3s.mp4 -frames:v 1 frame.png
```
