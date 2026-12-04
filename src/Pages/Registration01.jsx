import { useState } from "react";
import TextField from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import OutlinedInput from "@mui/material/OutlinedInput";
import InputLabel from "@mui/material/InputLabel";
import InputAdornment from "@mui/material/InputAdornment";
import FormControl from "@mui/material/FormControl";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import Button from "@mui/material/Button";

const Registration01 = () => {
  // ==========================================
  // 1. ALL STATES (Keep at the top for Firebase)
  // ==========================================

  // State to store all 4 input field values
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // State to store form validation error messages
  const [errors, setErrors] = useState({});

  // State to show or hide password text
  const [showPassword, setShowPassword] = useState(false);

  // State to show or hide confirm password text
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // ==========================================
  // 2. REGEX PATTERNS & HELPER FUNCTIONS
  // ==========================================

  // Basic email regex pattern
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Individual regex patterns for password rules
  const passwordRules = [
    {
      label: "At least 8 characters",
      passed: formData.password.length >= 8,
    },
    {
      label: "At least one uppercase letter (A-Z)",
      passed: /[A-Z]/.test(formData.password),
    },
    {
      label: "At least one lowercase letter (a-z)",
      passed: /[a-z]/.test(formData.password),
    },
    {
      label: "At least one number (0-9)",
      passed: /[0-9]/.test(formData.password),
    },
    {
      label: "At least one symbol (!@#$%^&*)",
      passed: /[^A-Za-z0-9]/.test(formData.password),
    },
  ];

  // Check if all password rules are satisfied
  const isPasswordValid = (password) => {
    return (
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[^A-Za-z0-9]/.test(password)
    );
  };

  // ==========================================
  // 3. EVENT HANDLERS & VALIDATION FUNCTIONS
  // ==========================================

  // Toggle password visibility
  const handleTogglePassword = () => {
    setShowPassword(!showPassword);
  };

  // Toggle confirm password visibility
  const handleToggleConfirmPassword = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  // Update form data when user types in any input box
  const handleChange = (field, value) => {
    setFormData({
      ...formData,
      [field]: value,
    });

    // Clear error message when user starts typing again
    if (errors[field]) {
      setErrors({
        ...errors,
        [field]: "",
      });
    }
  };

  // Validate all fields using regex before submitting
  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Please enter your full name";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Please enter your email";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password) {
      newErrors.password = "Please enter a password";
    } else if (!isPasswordValid(formData.password)) {
      newErrors.password =
        "Password must be at least 8 characters and include uppercase, lowercase, number, and symbol";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);

    // Return true if there are no errors
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission (You can add Firebase logic inside here later)
  const handleSubmit = (e) => {
    e.preventDefault();

    if (validateForm()) {
      console.log("Registration Data Ready:", formData);
      // Add your Firebase registration code here later
    }
  };

  // ==========================================
  // 4. SHARED MUI INPUT FIELD STYLING
  // ==========================================

  // Custom MUI styles so white text and borders look clear on the glass card
  const glassInputStyle = {
    width: "100%",
    "& .MuiOutlinedInput-root": {
      color: "#ffffff",
      borderRadius: "8px",
      backgroundColor: "rgba(255, 255, 255, 0.08)",
      "& fieldset": {
        borderColor: "rgba(255, 255, 255, 0.5)",
      },
      "&:hover fieldset": {
        borderColor: "#ffffff",
      },
      "&.Mui-focused fieldset": {
        borderColor: "#ffffff",
      },
    },
    "& .MuiInputLabel-root": {
      color: "rgba(255, 255, 255, 0.8)",
    },
    "& .MuiInputLabel-root.Mui-focused": {
      color: "#ffffff",
    },
    "& .MuiSvgIcon-root": {
      color: "#ffffff",
    },
  };

  // ==========================================
  // 5. UI RENDER SECTION
  // ==========================================
  return (
    // Full-screen container with background image
    <div
      className="min-h-screen w-full flex items-center justify-center bg-cover bg-center bg-no-repeat px-4 py-8"
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1656869090807-83b38be32df7?q=80&w=1194&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D')`,
      }}
    >
      {/* Glassmorphism Card Container */}
      <div className="w-full max-w-xl rounded-2xl bg-[#3d346b]/60 backdrop-blur-md border border-white/20 shadow-2xl px-6 py-8 sm:px-10 sm:py-10">
        {/* Page Title */}
        <h1 className="text-3xl sm:text-4xl font-bold text-white text-center mb-7 tracking-wide">
          Registration
        </h1>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* 1. Full Name Field */}
          <div>
            <TextField
              id="name"
              label="Full Name"
              variant="outlined"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              error={Boolean(errors.name)}
              sx={glassInputStyle}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-300">{errors.name}</p>
            )}
          </div>

          {/* 2. Email Field */}
          <div>
            <TextField
              id="email"
              label="E-Mail"
              type="email"
              variant="outlined"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              error={Boolean(errors.email)}
              sx={glassInputStyle}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-300">{errors.email}</p>
            )}
          </div>

          {/* 3. Password Field */}
          <div>
            <FormControl
              variant="outlined"
              error={Boolean(errors.password)}
              sx={glassInputStyle}
            >
              <InputLabel htmlFor="password-input">Password</InputLabel>
              <OutlinedInput
                id="password-input"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                label="Password"
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      onClick={handleTogglePassword}
                      edge="end"
                      aria-label="toggle password visibility"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                }
              />
            </FormControl>

            {/* Password rules checklist below password input */}
            <div className="mt-2 pl-1 text-xs space-y-1">
              <p className="font-semibold text-amber-200">
                Password must include:
              </p>
              <ul className="space-y-0.5">
                {passwordRules.map((rule) => (
                  <li
                    key={rule.label}
                    className={
                      rule.passed ? "text-emerald-300" : "text-white/75"
                    }
                  >
                    {rule.passed ? "✓ " : "• "}
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>

            {errors.password && (
              <p className="mt-1 text-xs text-red-300">{errors.password}</p>
            )}
          </div>

          {/* 4. Confirm Password Field */}
          <div>
            <FormControl
              variant="outlined"
              error={Boolean(errors.confirmPassword)}
              sx={glassInputStyle}
            >
              <InputLabel htmlFor="confirm-password-input">
                Confirm Password
              </InputLabel>
              <OutlinedInput
                id="confirm-password-input"
                type={showConfirmPassword ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={(e) =>
                  handleChange("confirmPassword", e.target.value)
                }
                label="Confirm Password"
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      onClick={handleToggleConfirmPassword}
                      edge="end"
                      aria-label="toggle confirm password visibility"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                }
              />
            </FormControl>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-300">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-3 flex justify-center">
            <Button
              type="submit"
              variant="contained"
              sx={{
                backgroundColor: "#ffffff",
                color: "#3d346b",
                fontWeight: "bold",
                textTransform: "none",
                fontSize: "1rem",
                paddingX: "40px",
                paddingY: "8px",
                borderRadius: "8px",
                "&:hover": {
                  backgroundColor: "#e5e7eb",
                },
              }}
            >
              Sign Up
            </Button>
          </div>
        </form>

        {/* Bottom Login Link */}
        <p className="mt-6 text-center text-xs sm:text-sm text-white/90">
          Already have an account?{" "}
          <a
            href="#login"
            className="text-sky-300 font-semibold hover:underline"
          >
            Log In
          </a>
        </p>
      </div>
    </div>
  );
};

export default Registration01;