# Kusa — video pitch y flyers (Remotion)

```
npm i
npm run dev                        # Studio
node generar_voz.mjs --render      # voz en off + render de ambos MP4 (ver ../guion_voz.txt)
npm run render                     # solo render: out/video_horizontal.mp4 y out/video_vertical.mp4
npx remotion still FlyerCuadrado ../flyer_1080x1080.png
npx remotion still FlyerStory ../flyer_1080x1920.png
```