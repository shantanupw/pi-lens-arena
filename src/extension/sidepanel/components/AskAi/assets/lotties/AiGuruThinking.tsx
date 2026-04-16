import { useLottie } from "lottie-react";

import lottie from "./aiguru_thinking.json";

const AiGuruThinking = () => {
  const options = {
    animationData: lottie,
    loop: true,
    style: {
      height: "50px",
      width: "50px",
    },
  };

  const { View } = useLottie(options);
  return View;
};

export default AiGuruThinking;
