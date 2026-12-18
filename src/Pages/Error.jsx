
import React from "react";
import { Link } from "react-router-dom";

const Error = () => {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-5 overflow-hidden">

      <div className="relative w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 items-center">

        {/* Green Background */}
        <div className="absolute right-0 top-0 w-1/2 h-full bg-green-600 rounded-l-[100px] hidden md:block"></div>

        {/* Left Content */}
        <div className="relative z-10 py-12">

          <h1 className="text-8xl sm:text-9xl font-extrabold text-green-600">
            404
          </h1>

          <div className="w-60 h-1.5 bg-green-600 rounded-full my-5"></div>

          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            Oops! Page Not Found
          </h2>

          <p className="text-gray-500 text-lg max-w-md leading-relaxed">
            Sorry, the page you are looking for could not be found.
            It may have been removed or the link might be incorrect.
          </p>

          <Link
            to="/"
            className="inline-block mt-8 bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-full font-semibold transition duration-300 shadow-lg"
          >
            ← Take Me Back
          </Link>

        </div>

        {/* Right Illustration */}
        <div className="relative z-10 flex justify-center items-center bg-green-600 md:bg-transparent py-12 rounded-3xl">

          <div className="text-center">
            <div className="text-[150px] sm:text-[200px] leading-none">
              🐰
            </div>

            <p className="text-white text-2xl font-bold mt-5">
              Don't Worry!
            </p>

            <p className="text-green-100 mt-2">
              Let's get you back home.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};

export default Error;
