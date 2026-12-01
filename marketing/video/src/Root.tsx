import { Composition, Still } from "remotion";
import { DURACION, Pitch } from "./Pitch";
import { Flyer } from "./Flyer";

// voz: true cuando exista public/voz.mp3 (ver ../guion_voz.txt)
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Horizontal" component={Pitch} durationInFrames={DURACION} fps={30} width={1920} height={1080} defaultProps={{ voz: true }} />
    <Composition id="Vertical" component={Pitch} durationInFrames={DURACION} fps={30} width={1080} height={1920} defaultProps={{ voz: true }} />
    <Still id="FlyerCuadrado" component={Flyer} width={1080} height={1080} />
    <Still id="FlyerStory" component={Flyer} width={1080} height={1920} />
  </>
);
