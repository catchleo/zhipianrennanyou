"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useMotionTemplate } from "framer-motion";

interface GlowingEffectProps {
  spread?: number;
  glow?: boolean;
  disabled?: boolean;
  proximity?: number;
  inactiveZone?: number;
  borderWidth?: number;
}

export function GlowingEffect({
  spread = 40,
  glow = true,
  disabled = false,
  proximity: _proximity = 64,
  inactiveZone: _inactiveZone = 0.01,
  borderWidth = 3,
}: GlowingEffectProps) {
  const ref = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [isHovering, setIsHovering] = useState(false);

  const springX = useSpring(mouseX, { stiffness: 500, damping: 50, mass: 0.5 });
  const springY = useSpring(mouseY, { stiffness: 500, damping: 50, mass: 0.5 });

  useEffect(() => {
    if (disabled) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      mouseX.set(x);
      mouseY.set(y);
    };

    const handleMouseEnter = () => setIsHovering(true);
    const handleMouseLeave = () => setIsHovering(false);

    ref.current?.addEventListener("mousemove", handleMouseMove);
    ref.current?.addEventListener("mouseenter", handleMouseEnter);
    ref.current?.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      ref.current?.removeEventListener("mousemove", handleMouseMove);
      ref.current?.removeEventListener("mouseenter", handleMouseEnter);
      ref.current?.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [disabled, mouseX, mouseY]);

  if (disabled) return null;

  return (
    <motion.div
      ref={ref}
      className="absolute inset-0 overflow-hidden rounded-inherit"
      animate={{
        opacity: isHovering ? 1 : 0,
      }}
      transition={{ duration: 0.3 }}
    >
      <div
        className="absolute inset-0"
        style={{
          padding: `${borderWidth}px`,
          WebkitMaskImage: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
        }}
      >
        <motion.div
          className="absolute inset-0 rounded-inherit animate-gradient"
          style={{
            background: useMotionTemplate`
              radial-gradient(circle at ${springX}px ${springY}px, 
                rgba(255, 0, 255, 0.8) 0px, 
                rgba(0, 255, 255, 0.6) ${spread}px, 
                rgba(255, 255, 0, 0.4) ${spread * 1.5}px, 
                rgba(0, 255, 0, 0.2) ${spread * 2}px, 
                transparent ${spread * 3}px)
            `,
          }}
        />
        
        <motion.div
          className="absolute inset-0 rounded-inherit animate-gradient"
          style={{
            background: useMotionTemplate`
              radial-gradient(circle at ${springX}px ${springY}px, 
                rgba(255, 105, 180, 0.6) 0px, 
                rgba(138, 43, 226, 0.4) ${spread}px, 
                rgba(70, 130, 180, 0.3) ${spread * 1.5}px, 
                rgba(64, 224, 208, 0.2) ${spread * 2}px, 
                transparent ${spread * 3}px)
            `,
            animation: "rainbowFlow 3s linear infinite",
          }}
        />
      </div>

      {glow && (
        <motion.div
          className="absolute inset-0 rounded-inherit"
          style={{
            background: useMotionTemplate`
              radial-gradient(circle at ${springX}px ${springY}px, 
                rgba(255, 0, 255, 0.15) 0px, 
                rgba(0, 255, 255, 0.1) ${spread * 2}px, 
                rgba(255, 255, 0, 0.05) ${spread * 3}px,
                transparent ${spread * 4}px)
            `,
          }}
        />
      )}

      <motion.div
        className="absolute inset-0 rounded-inherit animate-gradient-border"
        style={{
          borderImage: "linear-gradient(90deg, #ff00ff, #00ffff, #ffff00, #ff00ff) 1",
          animation: "rainbowFlow 3s linear infinite",
        }}
        animate={{
          opacity: isHovering ? 0.4 : 0,
        }}
        transition={{ duration: 0.3 }}
      />

      <style>{`
        @keyframes rainbowFlow {
          0% {
            filter: hue-rotate(0deg);
          }
          100% {
            filter: hue-rotate(360deg);
          }
        }
        .animate-gradient {
          animation: rainbowFlow 3s linear infinite;
        }
      `}</style>
    </motion.div>
  );
}