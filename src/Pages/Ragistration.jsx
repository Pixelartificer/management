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
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import CircularProgress from "@mui/material/CircularProgress";
import logo from "../assets/Logo.png";
import { Link, useNavigate } from "react-router-dom";
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithPopup,
  FacebookAuthProvider,
  GithubAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from "firebase/auth";

import facebook from "../assets/facebook.svg";
import mobile from "../assets/mobile.svg";
import gmail from "../assets//Gmail.svg";
import github from "../assets/Github.svg";

const Ragistration = () => {
  const auth = getAuth();
  const navigate = useNavigate();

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

  // 1. ALL STATES (Placed at top for Firebase)

  // Unique ID for password input accessibility
  const outlinedPasswordId = useId();

  // Password visibility toggle state
  const [showPassword, setShowPassword] = useState(false);

  // Unique ID for confirm password input accessibility
  const outlinedConfirmPasswordId = useId();

  // Confirm password visibility toggle state
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Loading state while registration is in progress
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form field values state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    gender: "",
    password: "",
    confirmPassword: "",
    dob: "",
  });

  // Validation errors state
  const [errors, setErrors] = useState({});

  // 2. REGEX PATTERNS & HELPER FUNCTIONS

  // Email regex pattern for basic format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Validate password rules (min 8 chars, uppercase, lowercase, number, symbol)
  const validatePasswordStrength = (password) => {
    return [
      {
        label: "At least 8 characters",
        passed: password.length >= 8,
      },
      {
        label: "At least one uppercase letter",
        passed: /[A-Z]/.test(password),
      },
      {
        label: "At least one lowercase letter",
        passed: /[a-z]/.test(password),
      },
      {
        label: "At least one number",
        passed: /[0-9]/.test(password),
      },
      {
        label: "At least one symbol",
        passed: /[^A-Za-z0-9]/.test(password),
      },
    ];
  };

  // Check whether all password rules are satisfied
  const isPasswordValid = (password) => {
    return validatePasswordStrength(password).every((rule) => rule.passed);
  };

  // 3. EVENT HANDLERS & SUBMIT FUNCTIONS

  // Toggle password visibility
  const handleClickShowPassword = () => {
    setShowPassword((show) => !show);
  };

  // Prevent button from stealing focus on mouse down
  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  // Prevent default behavior on mouse up
  const handleMouseUpPassword = (event) => {
    event.preventDefault();
  };

  // Toggle confirm password visibility
  const handleClickShowConfirmPassword = () => {
    setShowConfirmPassword((show) => !show);
  };

  // Update form field value and clear error when typing or selecting
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  // Handle form fields validation and register user with Firebase
  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Please enter your name";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Please enter your email";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.gender) {
      newErrors.gender = "Please select your gender";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Please enter your password";
    } else if (!isPasswordValid(formData.password)) {
      newErrors.password =
        "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a symbol.";
    }

    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (!formData.dob.trim()) {
      newErrors.dob = "Please enter your date of birth";
    }

    setErrors(newErrors);

    // Stop if any validation error exists
    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fix the errors in the form.");
      return;
    }

    // Start loader on submit button
    setIsSubmitting(true);

    // Create user in Firebase Authentication
    createUserWithEmailAndPassword(
      auth,
      formData.email.trim(),
      formData.password,
    )
      .then((userCredential) => {
        // Signed up successfully
        const user = userCredential.user;
        console.log("User registered:", user);
        navigate("/login");

        toast.success("Registration successful!");
        setIsSubmitting(false);

        // Reset form after success
        setFormData({
          name: "",
          email: "",
          gender: "",
          password: "",
          confirmPassword: "",
          dob: "",
        });
      })
      .catch((error) => {
        // Handle Firebase error
        console.log(error.code, error.message);
        toast.error(error.message);
        setIsSubmitting(false);
      });
  };

  // Check if confirm password does not match password
  const isConfirmMismatch =
    Boolean(formData.confirmPassword) &&
    formData.password !== formData.confirmPassword;

  // 4. SHARED MUI STYLING HELPERS

  // Shared MUI outlined field style matching the form fields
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

  // ==========================================
  // 5. UI RENDER SECTION
  // ==========================================
  return (
    <>
      {/* Toast notification container */}
      <Toaster position="top-right" reverseOrder={false} />

      <div className="min-h-screen w-full flex bg-[#EFEFEF] font-sans overflow-x-hidden">
        {/* Left column: registration form UI */}
        <div className="relative w-full lg:w-[54%] flex flex-col justify-center items-center px-6 py-10 sm:px-12 bg-linear-to-br from-[#F4F4F4] via-[#EFEFEF] to-[#E5E5E5] z-10">
          <div className="w-full max-w-135">
            {/* Header */}
            <div className="text-center lg:pl-24 mb-8">
              <h1 className="text-3xl sm:text-4xl font-bold text-[#228B22] tracking-tight">
                Registration
              </h1>
              <p className="text-[10px] sm:text-xs font-semibold tracking-widest text-gray-700 uppercase mt-1">
                CLICK FOR YOUR SHOOT
              </p>
            </div>

            {/* Form input fields */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-4 sm:space-y-5"
            >
              {/* Name field */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4">
                <label
                  htmlFor="name"
                  className="sm:w-40 sm:pt-3 text-xs font-bold uppercase tracking-wider text-gray-800"
                >
                  NAME
                </label>
                <div className="flex-1">
                  <TextField
                    id="name"
                    label="Full Name"
                    variant="outlined"
                    disabled={isSubmitting}
                    error={Boolean(errors.name)}
                    sx={getMatchedFieldSx(Boolean(errors.name))}
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                  />
                  {errors.name && (
                    <p className="mt-1 pl-2 text-xs font-medium text-red-600">
                      {errors.name}
                    </p>
                  )}
                </div>
              </div>

              {/* E-mail field */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4">
                <label
                  htmlFor="email"
                  className="sm:w-40 sm:pt-3 text-xs font-bold uppercase tracking-wider text-black"
                >
                  E-MAIL
                </label>
                <div className="flex-1">
                  <TextField
                    id="email"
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

              {/* Gender selection with MUI Radio Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 py-1">
                <span className="sm:w-40 sm:pt-2 text-xs font-bold uppercase tracking-wider text-gray-800">
                  GENDER
                </span>
                <div className="flex-1">
                  <RadioGroup
                    row
                    name="gender"
                    value={formData.gender}
                    onChange={(e) => handleChange("gender", e.target.value)}
                  >
                    {/* Male radio button */}
                    <FormControlLabel
                      value="male"
                      disabled={isSubmitting}
                      control={
                        <Radio
                          sx={{
                            color: errors.gender ? "#dc2626" : "#228B22",
                            "&.Mui-checked": {
                              color: "#228B22",
                            },
                          }}
                        />
                      }
                      label={
                        <span className="text-xs font-semibold tracking-wider uppercase text-gray-800">
                          MALE
                        </span>
                      }
                    />

                    {/* Female radio button */}
                    <FormControlLabel
                      value="female"
                      disabled={isSubmitting}
                      control={
                        <Radio
                          sx={{
                            color: errors.gender ? "#dc2626" : "#228B22",
                            "&.Mui-checked": {
                              color: "#228B22",
                            },
                          }}
                        />
                      }
                      label={
                        <span className="text-xs font-semibold tracking-wider uppercase text-gray-800">
                          FEMALE
                        </span>
                      }
                    />
                  </RadioGroup>

                  {errors.gender && (
                    <p className="mt-1 pl-1 text-xs font-medium text-red-600">
                      {errors.gender}
                    </p>
                  )}
                </div>
              </div>

              {/* Password field */}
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

                  {/* Password warning and requirement checklist */}
                  <div className="mt-1.5 pl-2 text-[11px] leading-relaxed text-amber-800">
                    {/* <p className="font-semibold">
                      Warning: Password must be at least 8 characters and
                      contain at least one uppercase letter, one lowercase
                      letter, one number, and one symbol.
                    </p> */}
                    <ul className="mt-1 space-y-0.5">
                      {validatePasswordStrength(formData.password).map(
                        (rule) => (
                          <li
                            key={rule.label}
                            className={
                              rule.passed ? "text-[#228B22]" : "text-gray-600"
                            }
                          >
                            {rule.passed ? "✓" : "•"} {rule.label}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>

                  {errors.password && (
                    <p className="mt-1 pl-2 text-xs font-medium text-red-600">
                      {errors.password}
                    </p>
                  )}
                </div>
              </div>

              {/* Confirm password field */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4">
                <label
                  htmlFor={`${outlinedConfirmPasswordId}-input`}
                  className="sm:w-40 sm:pt-3 text-xs font-bold uppercase tracking-wider text-gray-800"
                >
                  CONFIRM PASSWORD
                </label>
                <div className="flex-1">
                  <FormControl
                    variant="outlined"
                    disabled={isSubmitting}
                    error={Boolean(errors.confirmPassword) || isConfirmMismatch}
                    sx={getMatchedFieldSx(
                      Boolean(errors.confirmPassword) || isConfirmMismatch,
                    )}
                  >
                    <InputLabel htmlFor={`${outlinedConfirmPasswordId}-input`}>
                      Confirm Password
                    </InputLabel>
                    <OutlinedInput
                      id={`${outlinedConfirmPasswordId}-input`}
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={(e) =>
                        handleChange("confirmPassword", e.target.value)
                      }
                      endAdornment={
                        <InputAdornment position="end">
                          <IconButton
                            aria-label={
                              showConfirmPassword
                                ? "hide the confirm password"
                                : "display the confirm password"
                            }
                            onClick={handleClickShowConfirmPassword}
                            onMouseDown={handleMouseDownPassword}
                            onMouseUp={handleMouseUpPassword}
                            edge="end"
                          >
                            {showConfirmPassword ? (
                              <VisibilityOff />
                            ) : (
                              <Visibility />
                            )}
                          </IconButton>
                        </InputAdornment>
                      }
                      label="Confirm Password"
                    />
                  </FormControl>

                  {/* Warning when confirm password does not match password */}
                  {isConfirmMismatch && (
                    <p className="mt-1.5 pl-2 text-[11px] font-semibold text-amber-800">
                      Warning: Confirm password does not match the password.
                    </p>
                  )}

                  {errors.confirmPassword && (
                    <p className="mt-1 pl-2 text-xs font-medium text-red-600">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              {/* Date of birth field */}
              <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4">
                <label
                  htmlFor="dob"
                  className="sm:w-40 sm:pt-3 text-xs font-bold uppercase tracking-wider text-gray-800"
                >
                  DATE OF BIRTH
                </label>
                <div className="flex-1">
                  <TextField
                    id="dob"
                    name="dob"
                    type="date"
                    label="Date of Birth"
                    variant="outlined"
                    disabled={isSubmitting}
                    error={Boolean(errors.dob)}
                    sx={getMatchedFieldSx(Boolean(errors.dob))}
                    slotProps={{
                      inputLabel: { shrink: true },
                    }}
                    value={formData.dob}
                    onChange={(e) => handleChange("dob", e.target.value)}
                  />
                  {errors.dob && (
                    <p className="mt-1 pl-2 text-xs font-medium text-red-600">
                      {errors.dob}
                    </p>
                  )}
                </div>
              </div>

              {/* Submit button with loader while submitting */}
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
                  {isSubmitting ? "SUBMITTING..." : "CONFIRM"}
                </Button>
              </div>
            </form>

            {/* Footer login prompt */}

            <p className="mt-7 text-center lg:pl-36 text-xs sm:text-sm font-medium text-gray-900">
              Already have an Account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#228B22] hover:underline transition duration-200"
              >
                Log In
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

          {/* Torn paper edge effect on desktop */}
          <svg
            className="hidden lg:block absolute top-0 -right-6 h-full w-7 text-[#EFEFEF] drop-shadow-[4px_0_4px_rgba(0,0,0,0.25)] pointer-events-none"
            viewBox="0 0 24 800"
            preserveAspectRatio="none"
            fill="currentColor"
          >
            <path d="M0,0 L12,0 L16,18 L9,35 L18,54 L11,72 L15,90 L8,112 L19,135 L10,158 L16,180 L9,205 L17,228 L12,250 L20,275 L10,298 L16,322 L8,348 L18,372 L11,395 L15,420 L9,445 L19,470 L12,495 L17,520 L8,545 L16,570 L10,595 L18,620 L11,645 L15,670 L9,695 L19,720 L12,745 L16,772 L10,800 L0,800 Z" />
          </svg>
        </div>

        {/* Right column: landscape image hidden on mobile, visible on desktop */}
        {/* Right column: landscape image with a large responsive logo overlay */}
        <div className="relative hidden lg:block lg:w-[46%]">
          {/* Background landscape image */}
          <img
            src="https://images.unsplash.com/photo-1774816061821-b1cea7f5e915?q=80&w=1332&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="Landscape"
            className="h-full w-full object-cover"
          />

          {/* Dark overlay so the logo stands out clearly on the image */}
          <div className="absolute inset-0 bg-black/25 pointer-events-none" />

          {/* Large responsive logo centered over the image */}
          <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
            {/* Option 1: If you use a logo image file (replace src with your logo path) */}
            <img
              src={logo}
              alt="Brand Logo"
              className="w-36 h-36 lg:w-40 lg:h-40 xl:w-52 xl:h-52 2xl:w-64 2xl:h-64 object-contain drop-shadow-xl"
            />

            {/* Option 2: If you want a large text/icon logo instead, use this and remove the img above */}
            {/* <span className="text-4xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-extrabold tracking-wider text-white drop-shadow-lg text-center">
      YOUR LOGO
    </span> */}
          </div>
        </div>
      </div>
    </>
  );
};

export default Ragistration;
