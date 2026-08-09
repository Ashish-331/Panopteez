"use client";

import { motion } from "motion/react";
import { fadeUp, springSoft } from "@/lib/motion";

export default function Reveal({
  children,
  className = "",
  delay = 0,
  once = true,
  as = "div",
}) {
  const Component = motion[as] ?? motion.div;

  return (
    <Component
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: "-24px 0px -10% 0px" }}
      variants={fadeUp}
      transition={{ ...springSoft, delay }}
    >
      {children}
    </Component>
  );
}
