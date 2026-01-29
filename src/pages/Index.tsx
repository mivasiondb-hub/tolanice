import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { lazy, Suspense } from "react";
import PhoneFrame from "@/components/layout/PhoneFrame";
import PageTransition from "@/components/layout/PageTransition";
import ProtectedRoute from "@/components/ProtectedRoute";

// Lazy load pages for better initial load performance
const Feed = lazy(() => import("./Feed"));
const Profile = lazy(() => import("./Profile"));
const Community = lazy(() => import("./Community"));
const Create = lazy(() => import("./Create"));
const Vins = lazy(() => import("./Vins"));
const Search = lazy(() => import("./Search"));
const SignIn = lazy(() => import("./SignIn"));
const SignUp = lazy(() => import("./SignUp"));
const Messages = lazy(() => import("./Messages"));
const Chat = lazy(() => import("./Chat"));
const Notifications = lazy(() => import("./Notifications"));
const PostDetail = lazy(() => import("./PostDetail"));
const ReportCenter = lazy(() => import("./ReportCenter"));

// Loading fallback component
const PageLoader = () => (
  <div className="h-full w-full flex items-center justify-center bg-background">
    <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
  </div>
);

const Index = () => {
  const location = useLocation();

  return (
    <PhoneFrame>
      <AnimatePresence mode="wait">
        <Suspense fallback={<PageLoader />}>
          <Routes location={location} key={location.pathname}>
            <Route path="/signin" element={<PageTransition><SignIn /></PageTransition>} />
            <Route path="/signup" element={<PageTransition><SignUp /></PageTransition>} />
            <Route path="/" element={<ProtectedRoute><PageTransition><Feed /></PageTransition></ProtectedRoute>} />
            <Route path="/search" element={<ProtectedRoute><PageTransition><Search /></PageTransition></ProtectedRoute>} />
            <Route path="/vins" element={<ProtectedRoute><PageTransition><Vins /></PageTransition></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><PageTransition><Profile /></PageTransition></ProtectedRoute>} />
            <Route path="/profile/:userId" element={<ProtectedRoute><PageTransition><Profile /></PageTransition></ProtectedRoute>} />
            <Route path="/community" element={<ProtectedRoute><PageTransition><Community /></PageTransition></ProtectedRoute>} />
            <Route path="/create" element={<ProtectedRoute><PageTransition><Create /></PageTransition></ProtectedRoute>} />
            <Route path="/camera" element={<ProtectedRoute><PageTransition><Create /></PageTransition></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><PageTransition><Messages /></PageTransition></ProtectedRoute>} />
            <Route path="/chat/:recipientId" element={<ProtectedRoute><PageTransition><Chat /></PageTransition></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><PageTransition><Notifications /></PageTransition></ProtectedRoute>} />
            <Route path="/post/:postId" element={<ProtectedRoute><PageTransition><PostDetail /></PageTransition></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute><PageTransition><ReportCenter /></PageTransition></ProtectedRoute>} />
          </Routes>
        </Suspense>
      </AnimatePresence>
    </PhoneFrame>
  );
};

export default Index;
