import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Gavel, Mail, Lock, Eye, EyeOff } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const location = useLocation();
const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/users/login", {
        email: email.trim(),
        password,
      });

      const result = response.data;

      const token =
        result.token ||
        result.accessToken ||
        result.data?.token ||
        result.data?.accessToken;

      if (!token) {
        throw new Error("Login succeeded but no authentication token was returned.");
      }

      const user = result.user || result.data?.user;

      // Save token and user in the auth context
      login(token, user);

      navigate(
        location.state?.from?.pathname ||
          (user?.role === "admin" ? "/admin" : "/"),
        { replace: true }
      );
    } catch (err) {
      console.error("Login error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0b16] px-4 py-10 text-white">

      <div className="w-full max-w-md bg-[#17172a] border border-white/10 rounded-2xl p-8 shadow-2xl">

        {/* Logo */}
        <div className="text-center mb-8">

          <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Gavel size={32} />
          </div>

          <h1 className="text-3xl font-bold">
            BidHub
          </h1>

          <p className="text-gray-400 mt-2">
            Welcome back! Login to your account.
          </p>

        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">

          {/* Email */}
          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Email Address
            </label>

            <div className="flex items-center gap-3 bg-[#0b0b16] border border-gray-700 rounded-xl px-4">
              <Mail size={19} className="text-gray-400" />

              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-transparent py-3 outline-none text-white"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm text-gray-300 mb-2">
              Password
            </label>

            <div className="flex items-center gap-3 bg-[#0b0b16] border border-gray-700 rounded-xl px-4">
              <Lock size={19} className="text-gray-400" />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-transparent py-3 outline-none text-white"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-white"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-red-400 text-sm">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 py-3 rounded-xl font-semibold transition"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        {/* Signup Link */}
        <p className="text-center text-gray-400 mt-7 text-sm">
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="text-purple-400 hover:text-purple-300 font-semibold"
          >
            Sign Up
          </Link>
        </p>

        <Link
          to="/"
          className="block text-center text-gray-500 hover:text-white mt-5 text-sm"
        >
          Back to Home
        </Link>

      </div>
    </div>
  );
}

export default Login;
