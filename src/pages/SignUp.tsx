import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Lock, Sparkles, ArrowRight, Check, UserCircle2, Eye, EyeOff, Calendar } from "lucide-react";
import { useCreateUser } from "@/hooks/useUsers";
import { useCurrentUser } from "@/contexts/UserContext";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const SignUp = () => {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    displayName: "",
    username: "",
    email: "",
    password: "",
    gender: "male" as 'male' | 'female' | 'other',
    birthYear: new Date().getFullYear() - 13,
    birthMonth: 1,
    birthDay: 1
  });

  const navigate = useNavigate();
  const { setCurrentUser } = useCurrentUser();
  const createUserMutation = useCreateUser();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleNext = () => {
    if (step === 1 && !formData.displayName) {
      toast.error("Please enter your name");
      return;
    }
    if (step === 2 && !formData.username) {
      toast.error("Please enter a username");
      return;
    }
    if (step === 3 && !formData.email) {
      toast.error("Please enter your email");
      return;
    }
    if (step === 4 && !formData.password) {
      toast.error("Please enter a password");
      return;
    }
    setStep(step + 1);
  };

  const handleSignUp = async () => {
    // Validate age (must be at least 13)
    const birthDate = new Date(formData.birthYear, formData.birthMonth - 1, formData.birthDay);
    const age = Math.floor((new Date().getTime() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    
    if (age < 13) {
      toast.error("You must be at least 13 years old to join");
      return;
    }

    setIsLoading(true);

    try {
      const newUser = await createUserMutation.mutateAsync({
        username: formData.username,
        displayName: formData.displayName,
        email: formData.email,
        password: formData.password,
        gender: formData.gender,
        bio: `Hey there! I'm ${formData.displayName} 👋`,
      });

      setShowSuccess(true);
      
      setTimeout(() => {
        setCurrentUser(newUser);
        toast.success("Welcome to Tolanice! 🎉");
        navigate("/");
      }, 2000);
    } catch (error: any) {
      toast.error(error.message || "Failed to create account");
      setIsLoading(false);
    }
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", duration: 0.8 }}
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.2, 1] }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="w-32 h-32 mx-auto mb-6 rounded-full bg-white flex items-center justify-center shadow-2xl"
          >
            <Check className="w-16 h-16 text-green-500" strokeWidth={4} />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-4xl font-bold text-white mb-2"
          >
            Account Created! 🎉
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-white/90 text-lg"
          >
            Welcome to Tolanice, {formData.displayName}!
          </motion.p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-background via-background to-accent/5 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-5xl flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20 py-6">
        
        {/* Left side - Branding (desktop only) */}
        <div className="hidden lg:flex flex-1 flex-col items-center justify-center text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="mb-8"
          >
            <Sparkles className="w-24 h-24 text-primary" />
          </motion.div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent mb-4">
            Join Tolanice
          </h1>
          <p className="text-lg text-muted-foreground max-w-md">
            Share your moments, connect with friends, and discover amazing content
          </p>
        </div>

        {/* Right side - Multi-step Form */}
        <div className="w-full lg:flex-1 max-w-sm">
          {/* Progress bar */}
          <div className="mb-8">
            <div className="flex justify-between mb-2">
              <span className="text-xs text-muted-foreground">Step {step} of 6</span>
              <span className="text-xs text-muted-foreground">{Math.round((step / 6) * 100)}%</span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-primary to-purple-500"
                initial={{ width: "0%" }}
                animate={{ width: `${(step / 6) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={step}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 animate-scale-in bg-card/30 lg:bg-card/50 backdrop-blur-sm p-6 rounded-2xl border border-border/50"
              onSubmit={(e) => {
                e.preventDefault();
                if (step === 6) {
                  handleSignUp();
                } else {
                  handleNext();
                }
              }}
            >
              {step === 1 && (
                <>
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-foreground mb-2">What's your name?</h2>
                    <p className="text-sm text-muted-foreground">Let's get to know you</p>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="displayName" className="text-xs font-medium text-foreground">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        id="displayName"
                        name="displayName"
                        type="text"
                        value={formData.displayName}
                        onChange={handleChange}
                        className="w-full pl-10 pr-3 py-2.5 bg-secondary/50 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        placeholder="Enter your full name"
                        autoFocus
                      />
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-foreground mb-2">Pick a username</h2>
                    <p className="text-sm text-muted-foreground">This is how others will find you</p>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="username" className="text-xs font-medium text-foreground">
                      Username
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        id="username"
                        name="username"
                        type="text"
                        value={formData.username}
                        onChange={handleChange}
                        className="w-full pl-10 pr-3 py-2.5 bg-secondary/50 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        placeholder="Choose a unique username"
                        autoFocus
                      />
                    </div>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-foreground mb-2">Your email address</h2>
                    <p className="text-sm text-muted-foreground">We'll never share it with anyone</p>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="email" className="text-xs font-medium text-foreground">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full pl-10 pr-3 py-2.5 bg-secondary/50 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        placeholder="your@email.com"
                        autoFocus
                      />
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-foreground mb-2">Create a password</h2>
                    <p className="text-sm text-muted-foreground">Keep your account secure</p>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="password" className="text-xs font-medium text-foreground">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full pl-10 pr-10 py-2.5 bg-secondary/50 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        placeholder="Enter a strong password"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {step === 6 && (
                <>
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-foreground mb-2">When were you born?</h2>
                    <p className="text-sm text-muted-foreground">You must be at least 13 years old</p>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      {/* Month */}
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground">Month</label>
                        <select
                          value={formData.birthMonth}
                          onChange={(e) => setFormData({ ...formData, birthMonth: parseInt(e.target.value) })}
                          className="w-full px-3 py-2.5 bg-secondary/50 border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                            <option key={month} value={month}>
                              {new Date(2000, month - 1).toLocaleString('default', { month: 'short' })}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Day */}
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground">Day</label>
                        <select
                          value={formData.birthDay}
                          onChange={(e) => setFormData({ ...formData, birthDay: parseInt(e.target.value) })}
                          className="w-full px-3 py-2.5 bg-secondary/50 border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        >
                          {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                            <option key={day} value={day}>{day}</option>
                          ))}
                        </select>
                      </div>

                      {/* Year */}
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground">Year</label>
                        <select
                          value={formData.birthYear}
                          onChange={(e) => setFormData({ ...formData, birthYear: parseInt(e.target.value) })}
                          className="w-full px-3 py-2.5 bg-secondary/50 border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        >
                          {Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - 13 - i).map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground text-center">
                      Your birthday won't be shown publicly
                    </p>
                  </div>
                </>
              )}

              {step === 5 && (
                <>
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-bold text-foreground mb-2">One last thing!</h2>
                    <p className="text-sm text-muted-foreground">Select your gender</p>
                  </div>
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: 'male' })}
                      className={`w-full p-4 rounded-xl border-2 transition-all ${
                        formData.gender === 'male'
                          ? 'border-primary bg-primary/10 shadow-lg'
                          : 'border-border bg-secondary/30 hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          formData.gender === 'male' ? 'bg-primary' : 'bg-secondary'
                        }`}>
                          <UserCircle2 className={`w-6 h-6 ${
                            formData.gender === 'male' ? 'text-primary-foreground' : 'text-muted-foreground'
                          }`} />
                        </div>
                        <div className="flex-1 text-left">
                          <p className="font-semibold text-foreground">Male</p>
                          <p className="text-xs text-muted-foreground">He/Him</p>
                        </div>
                        {formData.gender === 'male' && (
                          <Check className="w-5 h-5 text-primary" />
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: 'female' })}
                      className={`w-full p-4 rounded-xl border-2 transition-all ${
                        formData.gender === 'female'
                          ? 'border-primary bg-primary/10 shadow-lg'
                          : 'border-border bg-secondary/30 hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          formData.gender === 'female' ? 'bg-primary' : 'bg-secondary'
                        }`}>
                          <UserCircle2 className={`w-6 h-6 ${
                            formData.gender === 'female' ? 'text-primary-foreground' : 'text-muted-foreground'
                          }`} />
                        </div>
                        <div className="flex-1 text-left">
                          <p className="font-semibold text-foreground">Female</p>
                          <p className="text-xs text-muted-foreground">She/Her</p>
                        </div>
                        {formData.gender === 'female' && (
                          <Check className="w-5 h-5 text-primary" />
                        )}
                      </div>
                    </button>
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep(step - 1)}
                    disabled={isLoading}
                    className="flex-1 py-3 px-6 bg-secondary text-foreground rounded-xl font-medium hover:bg-secondary/80 transition-all disabled:opacity-50"
                  >
                    Back
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-r from-primary to-purple-600 text-primary-foreground rounded-xl font-medium hover:shadow-lg hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                    step === 1 ? 'w-full' : 'flex-1'
                  }`}
                >
                  {isLoading ? (
                    "Creating..."
                  ) : step === 6 ? (
                    <>
                      Create Account
                      <Check className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      Next
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          </AnimatePresence>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <button
                onClick={() => navigate("/signin")}
                className="text-primary hover:underline font-medium"
              >
                Sign in
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
