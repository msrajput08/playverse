import { generate } from "./generate.js";
onmessage = ({ data }) => {
  postMessage(generate(data.level, data.two));
};
