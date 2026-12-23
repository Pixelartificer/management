import { useId, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import TextField from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import OutlinedInput from "@mui/material/OutlinedInput";
import InputLabel from "@mui/material/InputLabel";
import InputAdornment from "@mui/material/InputAdornment";
import FormControl from "@mui/material/FormControl";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import CircularProgress from "@mui/material/CircularProgress";
import logo from "../assets/Logo.png";
import { Link, useNavigate } from "react-router-dom";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  FacebookAuthProvider,
  GithubAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from "firebase/auth";
import { useDispatch } from "react-redux";
import { activeuser } from "../slices/activeuserSlice.js";

import facebook from "../assets/facebook.svg";
import mobile from "../assets/mobile.svg";
import gmail from "../assets/Gmail.svg";
import github from "../assets/Github.svg";

const LogIn = () => {
  const navigate = useNavigate();
  const auth = getAuth();
  const dispatch = useDispatch();

  // Login with G-Mail
  const gmailProvider = new GoogleAuthProvider();

  const handleGoogleSignIn = () => {
    signInWithPopup(auth, gmailProvider)
      .then((result) => {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        const token = credential?.accessToken;
        const user = result.user;

        console.log("Google User:", user.displayName, user.email, token);
        toast.success(`Welcome, ${user.displayName || "User"}!`);
        navigate("/home");
      })
      .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        const email = error?.customData?.email;
        const credential = GoogleAuthProvider.credentialFromError(error);

        console.error("Google Auth Error:", {
          errorCode,
          errorMessage,
          email,
          credential,
        });
        toast.error(errorMessage || "Google sign-in failed.");
      });
  };

  // Login with Facebook
  const facebookProvider = new FacebookAuthProvider();

  const handleFacebookSignIn = () => {
    signInWithPopup(auth, facebookProvider)
      .then((result) => {
        const user = result.user;
        const credential = FacebookAuthProvider.credentialFromResult(result);
        const accessToken = credential?.accessToken;

        console.log(
          "Facebook User:",
          user.displayName,
          user.email,
          accessToken,
        );
        toast.success(`Welcome, ${user.displayName || "User"}!`);
        navigate("/home");
      })
      .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        const email = error?.customData?.email;
        const credential = FacebookAuthProvider.credentialFromError(error);

        console.error("Facebook Auth Error:", {
          errorCode,
          errorMessage,
          email,
          credential,
        });
        toast.error(errorMessage || "Facebook sign-in failed.");
      });
  };

  // Login with Github
  const githubProvider = new GithubAuthProvider();

  const handleGithubSignIn = () => {
    signInWithPopup(auth, githubProvider)
      .then((result) => {
        const credential = GithubAuthProvider.credentialFromResult(result);
        const token = credential?.accessToken;
        const user = result.user;

        console.log("GitHub User:", user.displayName, user.email, token);
        toast.success(`Welcome, ${user.displayName || "User"}!`);
        navigate("/home");
      })
      .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        const email = error?.customData?.email;
        const credential = GithubAuthProvider.credentialFromError(error);

        console.error("GitHub Auth Error:", {
          errorCode,
          errorMessage,
          email,
          credential,
        });
        toast.error(errorMessage || "GitHub sign-in failed.");
      });
  };

  // Login with Mobile
  const [showPhoneBox, setShowPhoneBox] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("+880");
  const [otp, setOtp] = useState("");

  const setupRecaptcha = (containerId = "recaptcha-container") => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
        size: "invisible",
      });
    }
    return window.recaptchaVerifier;
  };

  const sendMobileOtp = async (phone) => {
    const appVerifier = setupRecaptcha("recaptcha-container");
    const confirmationResult = await signInWithPhoneNumber(
      auth,
      phone,
      appVerifier,
    );
    window.confirmationResult = confirmationResult;
    return confirmationResult;
  };

  const verifyMobileOtp = async (otpCode) => {
    if (!window.confirmationResult) {
      throw new Error("Please request an OTP first.");
    }
    const result = await window.confirmationResult.confirm(otpCode);
    return result.user;
  };

  const outlinedPasswordId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savePassword, setSavePassword] = useState(false);
  const [showResendVerification, setShowResendVerification] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState({});

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleClickShowPassword = () => {
    setShowPassword((show) => !show);
  };

  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  const handleMouseUpPassword = (event) => {
    event.preventDefault();
  };

  const handleSavePasswordChange = (event) => {
    setSavePassword(event.target.checked);
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail) {
      toast.error("Please enter your email first to reset password.");
      return;
    }

    if (!emailRegex.test(trimmedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      toast.success("Password reset link sent to your email!");
    } catch (error) {
      toast.error(error.message || "Could not send password reset email.");
    }
  };

  const handleResendVerification = async () => {
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail || !formData.password.trim()) {
      toast.error("Please enter your email and password first.");
      return;
    }

    setIsResending(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        formData.password,
      );

      if (userCredential.user.emailVerified) {
        toast.success("Your email is already verified! You can log in.");
        setShowResendVerification(false);
        return;
      }

      await sendEmailVerification(userCredential.user);
      await signOut(auth);
      toast.success("Verification email resent! Please check inbox or spam.");
    } catch (error) {
      console.error("Resend verification error:", error.code, error.message);
      toast.error(error.message || "Failed to resend verification email.");
    } finally {
      setIsResending(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail) {
      newErrors.email = "Please enter your email";
    } else if (!emailRegex.test(trimmedEmail)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Please enter your password";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Please check your email and password.");
      return;
    }

    setIsSubmitting(true);
    setShowResendVerification(false);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        formData.password,
      );

      const user = userCredential.user;

      if (!user.emailVerified) {
        await signOut(auth);
        setShowResendVerification(true);
        toast.error(
          "Please verify your email before logging in. Check inbox or spam.",
        );
        return;
      }

      console.log("Logged in user:", user);
      dispatch(activeuser(user));
      localStorage.setItem("activeuser", JSON.stringify(user));
      toast.success("Logged in successfully!");

      navigate("/dashboard");
    } catch (error) {
      console.error("Login error:", error.code, error.message);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        toast.error("Invalid email or password.");
      } else if (error.code === "auth/too-many-requests") {
        toast.error("Too many failed attempts. Please try again later.");
      } else {
        toast.error(error.message || "Failed to log in.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMatchedFieldSx = (hasError) => ({
    width: "100%",
    margin: 0,
    "& .MuiOutlinedInput-root": {
      borderRadius: "4px",
      backgroundColor: "transparent",
      fontSize: "0.875rem",
      color: "#1f2937",
      "& fieldset": {
        borderColor: hasError ? "#dc2626" : "rgba(0, 0, 0, 0.23)",
      },
      "&:hover fieldset": {
        borderColor: hasError ? "#dc2626" : "rgba(0, 0, 0, 0.87)",
      },
      "&.Mui-focused fieldset": {
        borderColor: hasError ? "#dc2626" : "#228B22",
      },
    },
    "& .MuiOutlinedInput-input": {
      fontSize: "0.875rem",
      color: "#1f2937",
    },
    "& .MuiInputLabel-root": {
      fontSize: "0.875rem",
      color: hasError ? "#dc2626" : "#6b7280",
      "&.Mui-focused": {
        color: hasError ? "#dc2626" : "#228B22",
      },
    },
  });

  return (
    <>
      <Toaster position="top-right" reverseOrder={false} />

      <div className="min-h-screen w-full flex bg-[#EFEFEF] font-sans overflow-x-hidden">
        <div className="relative hidden lg:block lg:w-[46%]">
          <img
            src="https://images.unsplash.com/photo-1506260408121-e353d10b87c7?q=80&w=1228&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="Landscape"
            className="h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-black/25 pointer-events-none" />

          <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
            <img
              src={logo}
              alt="Brand Logo"
              className="w-36 h-36 lg:w-40 lg:h-40 xl:w-52 xl:h-52 2xl:w-64 2xl:h-64 object-contain drop-shadow-xl"
            />
          </div>
        </div>

        <div className="relative w-full lg:w-[54%] flex flex-col justify-center items-center px-6 py-10 sm:px-12 bg-linear-to-br from-[#F4F4F4] via-[#EFEFEF] to-[#E5E5E5] z-10">
          <svg
            className="hidden lg:block absolute top-0 -left-6 h-full w-7 text-[#EFEFEF] drop-shadow-[-4px_0_4px_rgba(0,0,0,0.25)] pointer-events-none"
            viewBox="0 0 24 800"
            preserveAspectRatio="none"
            fill="currentColor"
          >
            <path d="M24,0 L12,0 L16,18 L9,35 L18,54 L11,72 L15,90 L8,112 L19,135 L10,158 L16,180 L9,205 L17,228 L12,250 L20,275 L10,298 L16,322 L8,348 L18,372 L11,395 L15,420 L9,445 L19,470 L12,495 L17,520 L8,545 L16,570 L10,595 L18,620 L11,645 L15,670 L9,695 L19,720 L12,745 L16,772 L10,800 L24,800 Z" />
          </svg>

          <div className="w-full max-w-135">
            <div className="text-center lg:pl-24 mb-8">
              <h1 className="text-3xl sm:text-4xl font-bold text-[#228B22] tracking-tight">
                Log In
              </h1>
              <p className="text-[10px] sm:text-xs font-semibold tracking-widest text-gray-700 uppercase mt-1">
                WELCOME BACK TO YOUR ACCOUNT
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-4 sm:space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4">
                <label
                  htmlFor="login-email"
                  className="sm:w-40 sm:pt-3 text-xs font-bold uppercase tracking-wider text-black"
                >
                  E-MAIL
                </label>
                <div className="flex-1">
                  <TextField
                    id="login-email"
                    label="E-Mail"
                    variant="outlined"
                    disabled={isSubmitting}
                    error={Boolean(errors.email)}
                    sx={getMatchedFieldSx(Boolean(errors.email))}
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                  />
                  {errors.email && (
                    <p className="mt-1 pl-2 text-xs font-medium text-red-600">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4">
                <label
                  htmlFor={`${outlinedPasswordId}-input`}
                  className="sm:w-40 sm:pt-3 text-xs font-bold uppercase tracking-wider text-gray-800"
                >
                  PASSWORD
                </label>
                <div className="flex-1">
                  <FormControl
                    variant="outlined"
                    disabled={isSubmitting}
                    error={Boolean(errors.password)}
                    sx={getMatchedFieldSx(Boolean(errors.password))}
                  >
                    <InputLabel htmlFor={`${outlinedPasswordId}-input`}>
                      Password
                    </InputLabel>
                    <OutlinedInput
                      id={`${outlinedPasswordId}-input`}
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => handleChange("password", e.target.value)}
                      endAdornment={
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={
                              showPassword
                                ? "hide the password"
                                : "display the password"
                            }
                            onClick={handleClickShowPassword}
                            onMouseDown={handleMouseDownPassword}
                            onMouseUp={handleMouseUpPassword}
                            edge="end"
                          >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      }
                      label="Password"
                    />
                  </FormControl>
                  {errors.password && (
                    <p className="mt-1 pl-2 text-xs font-medium text-red-600">
                      {errors.password}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={savePassword}
                          onChange={handleSavePasswordChange}
                          disabled={isSubmitting}
                          size="small"
                          sx={{
                            color: "#228B22",
                            "&.Mui-checked": {
                              color: "#228B22",
                            },
                          }}
                        />
                      }
                      label={
                        <span className="text-xs font-medium text-gray-700">
                          Save Password
                        </span>
                      }
                    />

                    <a
                      href="#forgot-password"
                      onClick={handleForgotPassword}
                      className="text-xs font-semibold text-[#228B22] hover:underline"
                    >
                      Forgot Password
                    </a>
                  </div>

                  {showResendVerification && (
                    <div className="mt-2 text-right">
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        disabled={isResending}
                        className="text-xs font-semibold text-[#228B22] hover:underline cursor-pointer disabled:opacity-60"
                      >
                        {isResending
                          ? "Resending verification..."
                          : "Resend Verification Email"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center lg:pl-36 gap-4">
                <Button
                  type="submit"
                  variant="contained"
                  color="success"
                  size="large"
                  disabled={isSubmitting}
                  startIcon={
                    isSubmitting ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : null
                  }
                >
                  {isSubmitting ? "LOGGING IN..." : "LOG IN"}
                </Button>
              </div>
            </form>

            <p className="mt-7 text-center lg:pl-36 text-xs sm:text-sm font-medium text-gray-900">
              Don't have an Account?{" "}
              <Link
                to="/registration"
                className="font-semibold text-[#228B22] hover:underline transition duration-200"
              >
                Sign Up
              </Link>
            </p>
          </div>

          {/* Social Media Logins Icon */}
          <div className="mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-6 md:gap-8 px-2 sm:px-4">
            <img
              onClick={handleGoogleSignIn}
              src={gmail}
              alt="gmail icon"
              className="size-10 cursor-pointer object-contain transition-transform hover:scale-110"
            />
            <img
              onClick={handleFacebookSignIn}
              src={facebook}
              alt="facebook icon"
              className="size-10 cursor-pointer object-contain transition-transform hover:scale-110"
            />
            <img
              onClick={() => setShowPhoneBox((prev) => !prev)}
              src={mobile}
              alt="mobile icon"
              className="size-10 cursor-pointer object-contain transition-transform hover:scale-110"
            />
            <img
              onClick={handleGithubSignIn}
              src={github}
              alt="github icon"
              className="size-10 cursor-pointer object-contain transition-transform hover:scale-110"
            />
          </div>

          {showPhoneBox && (
            <div className="mt-3 w-full max-w-sm space-y-3 rounded-md border border-gray-300 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Mobile OTP Login
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowPhoneBox(false);
                    setOtp("");
                  }}
                  aria-label="Close mobile login box"
                  className="rounded px-2 py-0.5 text-sm font-bold text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div id="recaptcha-container" />

              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+8801712345678"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
              />

              <button
                type="button"
                onClick={async () => {
                  try {
                    await sendMobileOtp(phoneNumber.trim());
                    toast.success("OTP sent!");
                  } catch (error) {
                    console.error(error.code, error.message);
                    toast.error(error.message || "Failed to send OTP");
                  }
                }}
                className="w-full rounded bg-[#228B22] px-3 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                Send OTP
              </button>

              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter OTP code"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
              />

              <button
                type="button"
                onClick={async () => {
                  try {
                    const user = await verifyMobileOtp(otp.trim());
                    console.log("Logged in user:", user);
                    toast.success("Phone login success!");
                    setShowPhoneBox(false);
                    setOtp("");
                    navigate("/home");
                  } catch (error) {
                    console.error(error.code, error.message);
                    toast.error(error.message || "Invalid OTP");
                  }
                }}
                className="w-full rounded bg-gray-800 px-3 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                Verify OTP
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default LogIn;