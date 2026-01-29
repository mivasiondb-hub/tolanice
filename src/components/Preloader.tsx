import { useState, useEffect } from "react";
import { motion } from "framer-motion";

const Preloader = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [shouldRender, setShouldRender] = useState(true);

  useEffect(() => {
    // Hide preloader after 4 seconds
    const timer = setTimeout(() => {
      console.log("Preloader hiding");
      setIsVisible(false);
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  // Remove from DOM after fade-out animation completes
  const handleAnimationComplete = () => {
    if (!isVisible) {
      setShouldRender(false);
    }
  };

  if (!shouldRender) {
    console.log("Preloader not visible");
    return null;
  }

  console.log("Preloader rendering");

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: isVisible ? 1 : 0 }}
      transition={{ duration: 0.5 }}
      onAnimationComplete={handleAnimationComplete}
      className="fixed inset-0 z-[9999] bg-background flex flex-col items-center justify-center"
      style={{ backgroundColor: '#1a1a2e' }} // Dark background for contrast
    >
      {/* Logo */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ 
          duration: 0.6,
          ease: "easeOut"
        }}
        className="mb-8"
      >
        <img 
          src="/tolanice_logo_dark.png" 
          alt="Tolanice Logo" 
          className="w-48 h-48 object-contain"
        />
      </motion.div>

      {/* Loading text */}
      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ 
          duration: 0.5,
          delay: 0.3,
          ease: "easeOut"
        }}
        className="text-foreground font-bold text-xl mb-4"
      >
        From All Things Web Technology Inc.
      </motion.p>

      {/* Loading bar */}
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: "200px" }}
        transition={{ 
          duration: 1.5,
          ease: "easeInOut"
        }}
        className="w-[200px] h-1 bg-secondary rounded-full overflow-hidden"
      >
        <motion.div
          className="h-full bg-gradient-to-r from-accent to-pink-500 rounded-full"
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ 
            duration: 1.5,
            ease: "easeInOut"
          }}
        />
      </motion.div>

      {/* Sparkle effects */}
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-yellow-400 rounded-full"
          initial={{ 
            x: Math.random() * 300 - 150,
            y: Math.random() * 300 - 150,
            opacity: 0,
            scale: 0
          }}
          animate={{ 
            x: Math.random() * 300 - 150,
            y: Math.random() * 300 - 150,
            opacity: [0, 1, 0],
            scale: [0, 1, 0]
          }}
          transition={{ 
            duration: 2,
            repeat: Infinity,
            delay: i * 0.2,
            ease: "easeInOut"
          }}
        />
      ))}
    </motion.div>
  );
};

export default Preloader;