import { Marquee } from "./motion/Motion";

function Trust() {
  const items = [
    "NITI Aayog, Government of India",
    "Ministry of Corporate Affairs",
    "Govt. of West Bengal",
    "NSDC skill network",
  ];
  return <Marquee items={items} />;
}

export default Trust;
