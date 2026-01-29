import { Camera, Image as ImageIcon, Sparkles, Upload, X, MessageSquare, Smile, Hash, AtSign, Type, Video, ArrowLeft } from "lucide-react";
import { useState, useRef } from "react";
import BottomNav from "@/components/layout/BottomNav";
import { useUploadFile } from "@/hooks/useUpload";
import { useCreatePost } from "@/hooks/usePosts";
import { useCurrentUser } from "@/contexts/UserContext";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

// 100+ Artistic Textured Gossip Backgrounds - Complex & Dramatic
const gradientBackgrounds = [
  // Dark Dramatic & Moody (1-25)
  'radial-gradient(circle at 20% 50%, #1a1a2e 0%, #16213e 40%, #0f3460 70%, #533483 100%)', // Deep midnight
  'radial-gradient(circle at 80% 20%, #0f0c29 0%, #302b63 50%, #24243e 100%)', // Dark purple mystery
  'radial-gradient(circle at 50% 50%, #000000 0%, #434343 50%, #000000 100%)', // Pure darkness
  'radial-gradient(circle at 30% 70%, #2c3e50 0%, #3498db 50%, #2c3e50 100%)', // Steel storm
  'radial-gradient(circle at 60% 40%, #141e30 0%, #243b55 60%, #141e30 100%)', // Night ocean
  'radial-gradient(circle at 40% 60%, #0f2027 0%, #203a43 50%, #2c5364 100%)', // Deep sea
  'radial-gradient(circle at 70% 30%, #360033 0%, #0b8793 60%, #360033 100%)', // Teal abyss
  'radial-gradient(circle at 25% 75%, #200122 0%, #6f0000 50%, #200122 100%)', // Blood moon
  'radial-gradient(circle at 55% 45%, #4b6cb7 0%, #182848 60%, #4b6cb7 100%)', // Cosmic night
  'radial-gradient(circle at 35% 65%, #1e3c72 0%, #2a5298 50%, #1e3c72 100%)', // Navy depth
  'radial-gradient(circle at 65% 35%, #2b5876 0%, #4e4376 60%, #2b5876 100%)', // Purple storm
  'radial-gradient(circle at 45% 55%, #000428 0%, #004e92 50%, #000428 100%)', // Ocean trench
  'radial-gradient(circle at 75% 25%, #283048 0%, #859398 60%, #283048 100%)', // Slate gray
  'radial-gradient(circle at 20% 80%, #134E5E 0%, #71B280 50%, #134E5E 100%)', // Forest shadow
  'radial-gradient(circle at 80% 80%, #360033 0%, #0b8793 40%, #005f6b 80%, #003d47 100%)', // Deep teal gradient
  'radial-gradient(circle at 50% 100%, #1a1a2e 0%, #16213e 30%, #e94560 60%, #533483 100%)', // Dark red burst
  'radial-gradient(circle at 0% 50%, #232526 0%, #414345 100%)', // Charcoal
  'radial-gradient(circle at 100% 0%, #3a1c71 0%, #d76d77 50%, #ffaf7b 100%)', // Dark rose gold
  'radial-gradient(circle at 50% 0%, #1a2a6c 0%, #b21f1f 50%, #fdbb2d 100%)', // Dark fire
  'radial-gradient(circle at 0% 100%, #4b134f 0%, #c94b4b 50%, #4b134f 100%)', // Wine dark
  'radial-gradient(circle at 100% 100%, #2c003e 0%, #8e0e00 50%, #2c003e 100%)', // Crimson void
  'radial-gradient(circle at 30% 30%, #000000 0%, #434343 30%, #e74c3c 60%, #000000 100%)', // Red spark
  'radial-gradient(circle at 70% 70%, #1c1c1c 0%, #3a3a3a 40%, #9b59b6 70%, #1c1c1c 100%)', // Purple ember
  'radial-gradient(circle at 40% 40%, #0a0a0a 0%, #1a1a1a 30%, #3498db 60%, #0a0a0a 100%)', // Blue flame
  'radial-gradient(circle at 60% 60%, #000000 0%, #2c2c2c 40%, #e67e22 70%, #000000 100%)', // Orange glow

  // Vibrant Bursts & Explosions (26-50)
  'radial-gradient(circle at 50% 50%, #FF6B6B 0%, #FF8E53 30%, #FFD93D 60%, #FF6B6B 100%)', // Hot explosion
  'radial-gradient(circle at 30% 70%, #f093fb 0%, #f5576c 50%, #f093fb 100%)', // Pink burst
  'radial-gradient(circle at 70% 30%, #4facfe 0%, #00f2fe 50%, #4facfe 100%)', // Cyan splash
  'radial-gradient(circle at 40% 60%, #43e97b 0%, #38f9d7 50%, #43e97b 100%)', // Mint explosion
  'radial-gradient(circle at 60% 40%, #FA8BFF 0%, #2BD2FF 40%, #2BFF88 80%, #FA8BFF 100%)', // Rainbow burst
  'radial-gradient(circle at 25% 75%, #FF0844 0%, #FFB199 50%, #FF0844 100%)', // Coral blast
  'radial-gradient(circle at 75% 25%, #FC466B 0%, #3F5EFB 50%, #FC466B 100%)', // Purple pink
  'radial-gradient(circle at 35% 65%, #FF3CAC 0%, #784BA0 40%, #2B86C5 80%, #FF3CAC 100%)', // Tri-color burst
  'radial-gradient(circle at 65% 35%, #FF057C 0%, #8D0B93 40%, #321575 80%, #FF057C 100%)', // Purple explosion
  'radial-gradient(circle at 45% 55%, #FF6FD8 0%, #3813C2 50%, #FF6FD8 100%)', // Neon purple
  'radial-gradient(circle at 55% 45%, #FD297B 0%, #FF5864 30%, #FF655B 60%, #FD297B 100%)', // Triple pink
  'radial-gradient(circle at 20% 20%, #FF6A00 0%, #EE0979 50%, #FF6A00 100%)', // Orange fire
  'radial-gradient(circle at 80% 80%, #F953C6 0%, #B91D73 50%, #F953C6 100%)', // Magenta burst
  'radial-gradient(circle at 50% 0%, #FF512F 0%, #DD2476 50%, #FF512F 100%)', // Red explosion
  'radial-gradient(circle at 0% 50%, #667eea 0%, #764ba2 50%, #667eea 100%)', // Purple mystery
  'radial-gradient(circle at 100% 50%, #89f7fe 0%, #66a6ff 50%, #89f7fe 100%)', // Sky burst
  'radial-gradient(circle at 50% 100%, #30cfd0 0%, #330867 50%, #30cfd0 100%)', // Teal deep
  'radial-gradient(circle at 0% 0%, #6a11cb 0%, #2575fc 50%, #6a11cb 100%)', // Royal blue
  'radial-gradient(circle at 100% 100%, #00c6ff 0%, #0072ff 50%, #00c6ff 100%)', // Ocean splash
  'radial-gradient(circle at 40% 40%, #0093E9 0%, #80D0C7 50%, #0093E9 100%)', // Aqua burst
  'radial-gradient(circle at 60% 60%, #00d2ff 0%, #3a47d5 50%, #00d2ff 100%)', // Electric burst
  'radial-gradient(circle at 30% 30%, #08AEEA 0%, #2AF598 50%, #08AEEA 100%)', // Neon green
  'radial-gradient(circle at 70% 70%, #4481eb 0%, #04befe 50%, #4481eb 100%)', // Blue explosion
  'radial-gradient(circle at 25% 50%, #fa709a 0%, #fee140 50%, #fa709a 100%)', // Sunset burst
  'radial-gradient(circle at 75% 50%, #ffecd2 0%, #fcb69f 50%, #ffecd2 100%)', // Peach glow

  // Warm Artistic Gradients (51-75)
  'radial-gradient(circle at 50% 50%, #f8b500 0%, #fceabb 60%, #f8b500 100%)', // Golden radiance
  'radial-gradient(circle at 30% 70%, #fbc2eb 0%, #a6c1ee 50%, #fbc2eb 100%)', // Lavender bloom
  'radial-gradient(circle at 70% 30%, #fda085 0%, #f6d365 50%, #fda085 100%)', // Mango burst
  'radial-gradient(circle at 40% 60%, #fad0c4 0%, #ffd1ff 50%, #fad0c4 100%)', // Pink champagne
  'radial-gradient(circle at 60% 40%, #FDEB71 0%, #F8D800 50%, #FDEB71 100%)', // Lemon radiance
  'radial-gradient(circle at 25% 75%, #FCCF31 0%, #F55555 50%, #FCCF31 100%)', // Flame burst
  'radial-gradient(circle at 75% 25%, #FDC830 0%, #F37335 50%, #FDC830 100%)', // Honey glow
  'radial-gradient(circle at 35% 65%, #FFE000 0%, #799F0C 50%, #FFE000 100%)', // Citrus burst
  'radial-gradient(circle at 65% 35%, #FFE985 0%, #FA742B 50%, #FFE985 100%)', // Sunrise glow
  'radial-gradient(circle at 45% 55%, #FFA8A8 0%, #FCFF00 50%, #FFA8A8 100%)', // Pink lemon
  'radial-gradient(circle at 55% 45%, #FFAA85 0%, #B3315F 50%, #FFAA85 100%)', // Coral bloom
  'radial-gradient(circle at 20% 80%, #FFB88C 0%, #DE6262 50%, #FFB88C 100%)', // Peachy burst
  'radial-gradient(circle at 80% 20%, #eecda3 0%, #ef629f 50%, #eecda3 100%)', // Cream berry
  'radial-gradient(circle at 50% 0%, #fee140 0%, #fa709a 50%, #fee140 100%)', // Sunset pink
  'radial-gradient(circle at 0% 50%, #ee9ca7 0%, #ffdde1 50%, #ee9ca7 100%)', // Rose quartz
  'radial-gradient(circle at 100% 50%, #de6262 0%, #ffb88c 50%, #de6262 100%)', // Coral peach
  'radial-gradient(circle at 50% 100%, #dd5e89 0%, #f7bb97 50%, #dd5e89 100%)', // Peachy rose
  'radial-gradient(circle at 0% 0%, #d66d75 0%, #e29587 50%, #d66d75 100%)', // Dusty rose
  'radial-gradient(circle at 100% 100%, #ddd6f3 0%, #faaca8 50%, #ddd6f3 100%)', // Lavender bloom
  'radial-gradient(circle at 40% 40%, #654ea3 0%, #eaafc8 50%, #654ea3 100%)', // Purple blush
  'radial-gradient(circle at 60% 60%, #f4c4f3 0%, #fc67fa 50%, #f4c4f3 100%)', // Hot pink soft
  'radial-gradient(circle at 30% 30%, #a1c4fd 0%, #c2e9fb 50%, #a1c4fd 100%)', // Baby blue
  'radial-gradient(circle at 70% 70%, #84fab0 0%, #8fd3f4 50%, #84fab0 100%)', // Aqua mint
  'radial-gradient(circle at 25% 25%, #96fbc4 0%, #f9f586 50%, #96fbc4 100%)', // Lime glow
  'radial-gradient(circle at 75% 75%, #e0c3fc 0%, #8ec5fc 50%, #e0c3fc 100%)', // Lavender sky

  // Cool Textured Gradients (76-100)
  'radial-gradient(circle at 50% 50%, #2193b0 0%, #6dd5ed 60%, #2193b0 100%)', // Ocean wave
  'radial-gradient(circle at 30% 70%, #cc2b5e 0%, #753a88 50%, #cc2b5e 100%)', // Plum burst
  'radial-gradient(circle at 70% 30%, #06beb6 0%, #48b1bf 50%, #06beb6 100%)', // Turquoise glow
  'radial-gradient(circle at 40% 60%, #eb3349 0%, #f45c43 50%, #eb3349 100%)', // Strawberry burst
  'radial-gradient(circle at 60% 40%, #02aab0 0%, #00cdac 50%, #02aab0 100%)', // Mint radiance
  'radial-gradient(circle at 25% 75%, #2af598 0%, #009efd 50%, #2af598 100%)', // Aqua neon
  'radial-gradient(circle at 75% 25%, #abdcff 0%, #0396ff 50%, #abdcff 100%)', // Sky bright
  'radial-gradient(circle at 35% 65%, #37ecba 0%, #72afd3 50%, #37ecba 100%)', // Aqua soft
  'radial-gradient(circle at 65% 35%, #48c6ef 0%, #6f86d6 50%, #48c6ef 100%)', // Sky purple
  'radial-gradient(circle at 45% 55%, #a8caba 0%, #5d4157 50%, #a8caba 100%)', // Forest mist
  'radial-gradient(circle at 55% 45%, #3f2b96 0%, #a8c0ff 50%, #3f2b96 100%)', // Purple deep
  'radial-gradient(circle at 20% 20%, #5f2c82 0%, #49a09d 50%, #5f2c82 100%)', // Purple teal
  'radial-gradient(circle at 80% 80%, #C04848 0%, #480048 50%, #C04848 100%)', // Deep wine
  'radial-gradient(circle at 50% 0%, #e43a15 0%, #e65245 50%, #e43a15 100%)', // Fire burst
  'radial-gradient(circle at 0% 50%, #56ab2f 0%, #a8e063 50%, #56ab2f 100%)', // Forest burst
  'radial-gradient(circle at 100% 50%, #614385 0%, #516395 50%, #614385 100%)', // Purple night glow
  'radial-gradient(circle at 50% 100%, #d4fc79 0%, #96e6a1 50%, #d4fc79 100%)', // Lime bloom
  'radial-gradient(circle at 0% 0%, #cfd9df 0%, #e2ebf0 50%, #cfd9df 100%)', // Soft pearl
  'radial-gradient(circle at 100% 100%, #fff1eb 0%, #ace0f9 50%, #fff1eb 100%)', // Cream sky
  'radial-gradient(circle at 40% 40%, #ebc0fd 0%, #d9ded8 50%, #ebc0fd 100%)', // Lilac cloud
  'radial-gradient(circle at 60% 60%, #FF9A8B 0%, #FF6A88 30%, #FF99AC 60%, #FF9A8B 100%)', // Soft pink burst
  'radial-gradient(circle at 30% 30%, #FF0099 0%, #493240 50%, #FF0099 100%)', // Deep secret
  'radial-gradient(circle at 70% 70%, #FFA17F 0%, #00223E 50%, #FFA17F 100%)', // Sunset dark
  'radial-gradient(circle at 25% 50%, #FF5F6D 0%, #FFC371 50%, #FF5F6D 100%)', // Warm glow
  'radial-gradient(circle at 75% 50%, #FF9966 0%, #FF5E62 50%, #FF9966 100%)', // Peach fire
];

const Create = () => {
  const [mode, setMode] = useState<'select' | 'gossip' | 'camera' | 'vins'>('select');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  
  // Gossip specific states
  const [gossipText, setGossipText] = useState("");
  const [selectedGradient, setSelectedGradient] = useState(gradientBackgrounds[0]);
  const [useBackground, setUseBackground] = useState(true); // NEW: Toggle for background
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [gossipImage, setGossipImage] = useState<File | null>(null);
  const [gossipImagePreview, setGossipImagePreview] = useState<string | null>(null);
  const gossipImageInputRef = useRef<HTMLInputElement>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const { currentUser } = useCurrentUser();
  const navigate = useNavigate();
  
  const uploadMutation = useUploadFile();
  const createPostMutation = useCreatePost();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVideoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (200MB = 200 * 1024 * 1024 bytes)
    const maxSize = 200 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("Video must be less than 200MB");
      return;
    }

    // Check if it's a video
    if (!file.type.startsWith('video/')) {
      toast.error("Please select a video file");
      return;
    }

    setSelectedFile(file);
    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress (in real app, use XMLHttpRequest or fetch with progress)
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          toast.success("✅ Video ready to post!");
          return 100;
        }
        return prev + 10;
      });
    }, 300);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setPreview("");
    setCaption("");
    setLocation("");
    setUploadProgress(0);
    setIsUploading(false);
    setMode('select');
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handlePost = async () => {
    if (!selectedFile || !currentUser) {
      toast.error("Please select a file to upload");
      return;
    }

    setIsUploading(true);
    
    try {
      const uploadResult = await uploadMutation.mutateAsync(selectedFile);
      
      await createPostMutation.mutateAsync({
        userId: currentUser._id,
        mediaUrl: uploadResult.url,
        caption,
        location,
        type: selectedFile.type.startsWith('video/') ? 'video' : 'image',
      });

      toast.success("Post created successfully!");
      handleClearFile();
      navigate('/');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error("Failed to create post");
    } finally {
      setIsUploading(false);
    }
  };

  const handleGossipImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setGossipImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setGossipImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGossipPost = async () => {
    if (!gossipText.trim() && !gossipImage) {
      toast.error("Please add text or an image");
      return;
    }
    
    if (!currentUser) {
      toast.error("You must be logged in");
      return;
    }

    setIsUploading(true);
    
    try {
      let finalImageUrl = '';

      // OPTION 1: Natural post (No background) - Skip canvas, post as regular text/image
      if (!useBackground) {
        // If user added an image, upload it
        if (gossipImage) {
          const uploadResult = await uploadMutation.mutateAsync(gossipImage);
          finalImageUrl = uploadResult.url;
        }
        // For natural posts without background, just post text + optional image
        // No canvas rendering needed!
      } 
      // OPTION 2: Image only (no text, no gradient)
      else if (gossipImage && !gossipText.trim()) {
        const uploadResult = await uploadMutation.mutateAsync(gossipImage);
        finalImageUrl = uploadResult.url;
      } 
      // OPTION 3: Colored background post - Render canvas
      else {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = gossipImagePreview ? 1350 : 1080; // Taller if image included
      const ctx = canvas.getContext('2d')!;

      // Draw gradient background
      const gradient = ctx.createLinearGradient(0, 0, 1080, canvas.height);
      const colors = selectedGradient.match(/hsl\([^)]+\)|#[0-9a-f]{6}|rgb\([^)]+\)/gi) || [];
      if (colors.length >= 2) {
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(1, colors[1]);
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1080, canvas.height);

      // Draw user info at top (Twitter-style)
      // Avatar
      const avatarSize = 60;
      const avatarX = 40;
      const avatarY = 40;
      
      // Load and draw avatar
      if (currentUser.avatar) {
        const avatarImg = new Image();
        avatarImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          avatarImg.onload = () => {
            ctx.save();
            ctx.beginPath();
            ctx.arc(avatarX + avatarSize/2, avatarY + avatarSize/2, avatarSize/2, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(avatarImg, avatarX, avatarY, avatarSize, avatarSize);
            ctx.restore();
            resolve(true);
          };
          avatarImg.onerror = reject;
          avatarImg.src = currentUser.avatar;
        }).catch(() => {
          // If avatar fails, draw placeholder circle
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(avatarX + avatarSize/2, avatarY + avatarSize/2, avatarSize/2, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Display name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Inter, sans-serif';
      ctx.fillText(currentUser.displayName, avatarX + avatarSize + 20, avatarY + 25);
      
      // Username
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '20px Inter, sans-serif';
      ctx.fillText(`@${currentUser.username}`, avatarX + avatarSize + 20, avatarY + 50);

      // Draw gossip text with Facebook-style layout
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; // Always center for Facebook-style
      
      // Facebook-style dynamic font sizing based on text length
      const textLength = gossipText.length;
      let actualFontSize;
      
      if (textLength < 40) {
        actualFontSize = 42; // Large for short text
      } else if (textLength < 80) {
        actualFontSize = 36; // Medium
      } else if (textLength < 120) {
        actualFontSize = 30; // Smaller
      } else if (textLength < 200) {
        actualFontSize = 26; // Even smaller
      } else {
        actualFontSize = 22; // Smallest for very long text
      }
      
      ctx.font = `600 ${actualFontSize}px Inter, sans-serif`;

      // Facebook-style: generous padding, centered, max-width constraint
      const sidePadding = 100; // 100px padding on each side
      const maxWidth = 880; // 1080 - 200 = 880px max text width
      const x = 540; // Center of canvas
      const lineHeight = actualFontSize * 1.35;
      
      // Advanced word wrap that breaks long words (like WhatsApp/Facebook)
      const words = gossipText.split(' ');
      let lines: string[] = [];
      let currentLine = '';
      
      words.forEach(word => {
        const testLine = currentLine + (currentLine ? ' ' : '') + word;
        const metrics = ctx.measureText(testLine);
        
        // If line is too long and we have content, push current line and start new one
        if (metrics.width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
          
          // Check if single word is too long - break it into chunks
          const wordMetrics = ctx.measureText(word);
          if (wordMetrics.width > maxWidth) {
            let remainingWord = word;
            currentLine = '';
            
            while (remainingWord.length > 0) {
              let chunk = '';
              for (let i = 1; i <= remainingWord.length; i++) {
                const testChunk = remainingWord.substring(0, i);
                const chunkMetrics = ctx.measureText(testChunk);
                if (chunkMetrics.width <= maxWidth) {
                  chunk = testChunk;
                } else {
                  break;
                }
              }
              
              if (chunk.length === 0) chunk = remainingWord[0]; // At least take one char
              lines.push(chunk);
              remainingWord = remainingWord.substring(chunk.length);
            }
          }
        } else {
          currentLine = testLine;
        }
      });
      if (currentLine) lines.push(currentLine);

      // Calculate total text height
      const totalTextHeight = lines.length * lineHeight;
      
      // Calculate available space for text (between header and bottom, or before image)
      const headerEndY = avatarY + avatarSize + 20; // End of header area
      const bottomPadding = gossipImagePreview ? 480 : 60; // Leave space for image or bottom padding
      const availableHeight = canvas.height - headerEndY - bottomPadding;
      
      // Center text vertically in available space (like Facebook)
      // If text is short, center it. If text fills the space, start from top of available area
      let textStartY;
      if (totalTextHeight < availableHeight) {
        // Center the text vertically
        textStartY = headerEndY + (availableHeight - totalTextHeight) / 2 + actualFontSize;
      } else {
        // Text is too long, start from top of available area
        textStartY = headerEndY + 40 + actualFontSize;
      }

      // Draw all lines
      lines.forEach((line, i) => {
        ctx.fillText(line, x, textStartY + i * lineHeight, maxWidth);
      });

      // Draw image if provided
      if (gossipImagePreview) {
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = () => {
            const imgY = textStartY + lines.length * lineHeight + 40;
            const imgHeight = 400;
            const imgWidth = 1000;
            const imgX = 40;
            
            // Draw rounded rectangle background
            ctx.save();
            const radius = 20;
            ctx.beginPath();
            ctx.moveTo(imgX + radius, imgY);
            ctx.lineTo(imgX + imgWidth - radius, imgY);
            ctx.quadraticCurveTo(imgX + imgWidth, imgY, imgX + imgWidth, imgY + radius);
            ctx.lineTo(imgX + imgWidth, imgY + imgHeight - radius);
            ctx.quadraticCurveTo(imgX + imgWidth, imgY + imgHeight, imgX + imgWidth - radius, imgY + imgHeight);
            ctx.lineTo(imgX + radius, imgY + imgHeight);
            ctx.quadraticCurveTo(imgX, imgY + imgHeight, imgX, imgY + imgHeight - radius);
            ctx.lineTo(imgX, imgY + radius);
            ctx.quadraticCurveTo(imgX, imgY, imgX + radius, imgY);
            ctx.closePath();
            ctx.clip();
            
            // Calculate dimensions to cover the area
            const scale = Math.max(imgWidth / img.width, imgHeight / img.height);
            const scaledWidth = img.width * scale;
            const scaledHeight = img.height * scale;
            const offsetX = (imgWidth - scaledWidth) / 2;
            const offsetY = (imgHeight - scaledHeight) / 2;
            
            ctx.drawImage(img, imgX + offsetX, imgY + offsetY, scaledWidth, scaledHeight);
            ctx.restore();
            resolve(true);
          };
          img.onerror = reject;
          img.src = gossipImagePreview;
        }).catch(console.error);
      }

      // Convert canvas to blob
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      });

      if (!blob) {
        toast.error("Failed to create gossip image");
        setIsUploading(false);
        return;
      }

      const file = new File([blob], 'gossip.png', { type: 'image/png' });
      const uploadResult = await uploadMutation.mutateAsync(file);
      finalImageUrl = uploadResult.url;
      }

      // Create the post with the final image URL
      await createPostMutation.mutateAsync({
        userId: currentUser._id,
        mediaUrl: finalImageUrl,
        caption: gossipText.trim() || (gossipImage ? 'Shared an image' : ''),
        location,
        type: 'image',
      });

      toast.success("Posted successfully! 🔥");
      setGossipText("");
      setGossipImage(null);
      setGossipImagePreview(null);
      setMode('select');
      navigate('/');
    } catch (error) {
      console.error('Gossip post error:', error);
      toast.error("Failed to create post");
    } finally {
      setIsUploading(false);
    }
  };

  // Gossip Creation Screen
  if (mode === 'gossip') {
    return (
      <div className="relative h-full w-full bg-background flex flex-col">
        {/* Header */}
        <div className="p-4 flex items-center justify-between border-b border-border lg:pl-24">
          <button onClick={() => setMode('select')} className="text-foreground hover:text-accent transition-colors">
            <X className="w-6 h-6" />
          </button>
          <h2 className="text-lg font-semibold text-foreground">Create Gossip</h2>
          <button 
            onClick={handleGossipPost}
            disabled={isUploading || (!gossipText.trim() && !gossipImage)}
            className="px-5 py-2 bg-accent text-white rounded-full font-medium hover:bg-accent/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? 'Posting...' : 'Post'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pb-24 scrollbar-hide lg:pl-24" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {/* Gossip Preview */}
          <div className="p-4 lg:p-6 lg:max-w-4xl lg:mx-auto">
            <div 
              className={`w-full rounded-2xl flex flex-col relative overflow-hidden shadow-lg ${
                useBackground ? '' : 'bg-card border border-border'
              }`}
              style={ useBackground ? {
                background: selectedGradient,
                minHeight: gossipImagePreview ? '500px' : '400px'
              } : {
                minHeight: '300px'
              }}
            >
              {/* Author Info (Twitter-style) - Fixed at top */}
              <div className="flex items-center gap-3 p-6 pb-0">
                <img
                  src={currentUser?.avatar}
                  alt={currentUser?.username}
                  className={`w-12 h-12 rounded-full object-cover ${
                    useBackground ? 'border-2 border-white/50 shadow-lg' : 'border-2 border-border'
                  }`}
                />
                <div>
                  <p className={`font-bold text-sm ${
                    useBackground ? 'text-white drop-shadow-md' : 'text-foreground'
                  }`}>{currentUser?.displayName}</p>
                  <p className={`text-xs ${
                    useBackground ? 'text-white/70' : 'text-muted-foreground'
                  }`}>@{currentUser?.username}</p>
                </div>
              </div>

              {/* Gossip Text - Centered vertically in remaining space */}
              <div className={`flex-1 flex items-center px-6 ${gossipImagePreview ? 'pb-2' : 'pb-6'}`}>
                <textarea
                  value={gossipText}
                  onChange={(e) => setGossipText(e.target.value)}
                  placeholder="What's happening?"
                  className={`w-full bg-transparent resize-none outline-none font-semibold ${
                    useBackground 
                      ? 'text-white placeholder:text-white/50 drop-shadow-md' 
                      : 'text-foreground placeholder:text-muted-foreground'
                  }`}
                  style={{
                    textAlign,
                    fontSize: fontSize === 'small' ? '1.25rem' : fontSize === 'medium' ? '1.5rem' : '2rem',
                    lineHeight: '1.4',
                    whiteSpace: 'pre-wrap',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word',
                    minHeight: gossipText.length > 100 ? '150px' : '80px',
                  }}
                  maxLength={400}
                />
              </div>

              {/* Image Preview */}
              {gossipImagePreview && (
                <div className="relative mx-6 mb-6 rounded-xl overflow-hidden shadow-lg">
                  <img
                    src={gossipImagePreview}
                    alt="Gossip attachment"
                    className="w-full h-64 object-cover"
                  />
                  <button
                    onClick={() => {
                      setGossipImage(null);
                      setGossipImagePreview(null);
                    }}
                    className="absolute top-2 right-2 w-8 h-8 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center transition-colors"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between mt-3">
              <p className="text-sm text-muted-foreground">{gossipText.length}/400</p>
              
              {/* Add Image Button */}
              <input
                ref={gossipImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleGossipImageSelect}
                className="hidden"
              />
              <button
                onClick={() => gossipImageInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-accent/20 hover:bg-accent/30 text-accent rounded-xl transition-colors"
              >
                <ImageIcon className="w-4 h-4" />
                <span className="text-sm font-medium">Add Image</span>
              </button>
            </div>
          </div>

          {/* Text Controls */}
          <div className="px-4 lg:px-6 lg:max-w-4xl lg:mx-auto space-y-6">
            {/* Text Alignment */}
            <div className="bg-card/50 rounded-2xl p-4 border border-border/50">
              <label className="text-sm font-semibold text-foreground mb-3 block">Text Alignment</label>
              <div className="flex gap-3">
                <button
                  onClick={() => setTextAlign('left')}
                  className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${textAlign === 'left' ? 'bg-accent text-white shadow-lg' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
                >
                  Left
                </button>
                <button
                  onClick={() => setTextAlign('center')}
                  className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${textAlign === 'center' ? 'bg-accent text-white shadow-lg' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
                >
                  Center
                </button>
                <button
                  onClick={() => setTextAlign('right')}
                  className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${textAlign === 'right' ? 'bg-accent text-white shadow-lg' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
                >
                  Right
                </button>
              </div>
            </div>

            {/* Font Size */}
            <div className="bg-card/50 rounded-2xl p-4 border border-border/50">
              <label className="text-sm font-semibold text-foreground mb-3 block">Text Size</label>
              <div className="flex gap-3">
                <button
                  onClick={() => setFontSize('small')}
                  className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${fontSize === 'small' ? 'bg-accent text-white shadow-lg' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
                >
                  <span className="text-sm">Small</span>
                </button>
                <button
                  onClick={() => setFontSize('medium')}
                  className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${fontSize === 'medium' ? 'bg-accent text-white shadow-lg' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
                >
                  <span className="text-base">Medium</span>
                </button>
                <button
                  onClick={() => setFontSize('large')}
                  className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${fontSize === 'large' ? 'bg-accent text-white shadow-lg' : 'bg-secondary text-foreground hover:bg-secondary/80'}`}
                >
                  <span className="text-lg">Large</span>
                </button>
              </div>
            </div>

            {/* Background Selector */}
            <div className="bg-card/50 rounded-2xl p-4 border border-border/50">
              <label className="text-sm font-semibold text-foreground mb-3 block">Choose Background</label>
              
              {/* None Option - Natural Post */}
              <button
                onClick={() => setUseBackground(false)}
                className={`w-full mb-3 p-4 rounded-xl border-2 transition-all ${
                  !useBackground 
                    ? 'border-accent bg-accent/10 shadow-lg' 
                    : 'border-border bg-secondary/30 hover:border-accent/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center shadow-inner">
                    <span className="text-2xl">👤</span>
                  </div>
                  <div className="text-left flex-1">
                    <p className="font-semibold text-foreground">None - Natural Post</p>
                    <p className="text-xs text-muted-foreground">Post with your profile picture</p>
                  </div>
                  {!useBackground && (
                    <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center shadow-lg">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </button>

              {/* Colored Backgrounds Button */}
              <button
                onClick={() => setUseBackground(true)}
                className={`w-full mb-3 p-4 rounded-xl border-2 transition-all ${
                  useBackground 
                    ? 'border-accent bg-accent/10 shadow-lg' 
                    : 'border-border bg-secondary/30 hover:border-accent/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 flex items-center justify-center shadow-lg">
                    <span className="text-2xl">🎨</span>
                  </div>
                  <div className="text-left flex-1">
                    <p className="font-semibold text-foreground">Colored Background</p>
                    <p className="text-xs text-muted-foreground">Choose from 100+ gossip themes</p>
                  </div>
                  {useBackground && (
                    <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center shadow-lg">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </button>

              {/* Gradient Grid - Only show if background is enabled */}
              {useBackground && (
                <div className="grid grid-cols-6 lg:grid-cols-8 gap-2 max-h-64 overflow-y-auto p-3 bg-secondary/30 rounded-xl scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  {gradientBackgrounds.map((gradient, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedGradient(gradient)}
                      className={`w-full aspect-square rounded-xl transition-all hover:scale-105 ${selectedGradient === gradient ? 'ring-4 ring-accent ring-offset-2 ring-offset-background scale-110 shadow-lg' : 'shadow-md'}`}
                      style={{ background: gradient }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <BottomNav />
      </div>
    );
  }

  // Image Preview Screen
  if (preview && selectedFile) {
    return (
      <div className="relative h-full w-full bg-background flex flex-col">
        <div className="p-4 flex items-center justify-between border-b border-border lg:pl-24">
          <button onClick={handleClearFile} className="text-foreground hover:text-accent transition-colors">
            <X className="w-6 h-6" />
          </button>
          <h2 className="text-lg font-semibold text-foreground">New Post</h2>
          <button 
            onClick={handlePost}
            disabled={isUploading}
            className="px-5 py-2 bg-accent text-white rounded-full font-medium hover:bg-accent/90 transition-all disabled:opacity-50"
          >
            {isUploading ? 'Posting...' : 'Post'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pb-24 scrollbar-hide lg:pl-24" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="w-full p-4 bg-secondary/50 lg:max-w-4xl lg:mx-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground">Uploading video...</span>
                <span className="text-sm text-muted-foreground">{uploadProgress}%</span>
              </div>
              {/* Boiling water animation progress bar */}
              <div className="relative w-full h-3 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  className="absolute top-0 left-0 h-full bg-gradient-to-r from-accent to-pink-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${uploadProgress}%` }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Bubbling effect */}
                  <motion.div
                    className="absolute inset-0 bg-white/20"
                    animate={{
                      backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "linear"
                    }}
                    style={{
                      backgroundSize: '200% 100%',
                      backgroundImage: 'radial-gradient(circle, white 20%, transparent 20%)',
                    }}
                  />
                </motion.div>
              </div>
            </div>
          )}

          <div className="lg:max-w-4xl lg:mx-auto lg:p-6">
            <div className="relative w-full aspect-square lg:rounded-2xl lg:overflow-hidden lg:shadow-xl">
              {selectedFile?.type.startsWith('video/') ? (
                <video src={preview} controls className="w-full h-full object-cover" />
              ) : (
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              )}
            </div>

            <div className="p-4 lg:p-6 space-y-4">
              <div className="bg-card/50 rounded-2xl p-4 border border-border/50">
                <label className="text-sm font-semibold text-foreground mb-2 block">Caption</label>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write a caption..."
                  className="w-full p-3 bg-secondary text-foreground rounded-xl border border-border focus:ring-2 focus:ring-accent focus:border-transparent resize-none transition-all"
                  rows={3}
                />
              </div>

              <div className="bg-card/50 rounded-2xl p-4 border border-border/50">
                <label className="text-sm font-semibold text-foreground mb-2 block">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Add location"
                  className="w-full p-3 bg-secondary text-foreground rounded-xl border border-border focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        <BottomNav />
      </div>
    );
  }

  // Selection Screen
  return (
    <div className="relative h-full w-full bg-background flex flex-col items-center justify-center lg:pl-24">
      {/* Mobile Back Button */}
      <div className="lg:hidden absolute top-4 left-4 z-10">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 px-3 py-2 rounded-full bg-secondary/80 backdrop-blur-sm text-foreground hover:bg-secondary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Back</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center px-8"
      >
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-accent/30 to-pink-500/30 flex items-center justify-center mx-auto mb-6 shadow-xl">
          <Sparkles className="w-12 h-12 text-accent" />
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-3">Create Something New</h1>
        <p className="text-muted-foreground mb-10 text-lg">Share your story with the world</p>
        
        <div className="flex gap-5 justify-center">
          {/* Gossip Button */}
          <motion.button 
            whileHover={{ scale: 1.05, y: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setMode('gossip')}
            className="flex flex-col items-center gap-3 p-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-3xl hover:shadow-2xl transition-all shadow-lg"
          >
            <MessageSquare className="w-10 h-10 text-white" />
            <span className="text-base font-semibold text-white">Gossip</span>
          </motion.button>

          {/* Camera Button */}
          <motion.button 
            whileHover={{ scale: 1.05, y: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setMode('camera');
              fileInputRef.current?.click();
            }}
            className="flex flex-col items-center gap-3 p-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-3xl hover:shadow-2xl transition-all shadow-lg"
          >
            <Camera className="w-10 h-10 text-white" />
            <span className="text-base font-semibold text-white">Camera</span>
          </motion.button>

          {/* Vins (Video) Button */}
          <motion.button 
            whileHover={{ scale: 1.05, y: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setMode('vins');
              videoInputRef.current?.click();
            }}
            className="flex flex-col items-center gap-3 p-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-3xl hover:shadow-2xl transition-all shadow-lg"
          >
            <Video className="w-10 h-10 text-white" />
            <span className="text-base font-semibold text-white">Vins</span>
          </motion.button>
        </div>

        {/* Hidden video input */}
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handleVideoSelect}
        />
      </motion.div>
      
      <BottomNav />
    </div>
  );
};

export default Create;
