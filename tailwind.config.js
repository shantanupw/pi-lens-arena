import tailwindScrollbar from "tailwind-scrollbar";
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./src/**/*.html"],
  theme: {
    extend: {
      screens: {
        'xs': '480px',
      },
      colors: {
        grey: {
          6: "#101014",
          10: "#17171c",
          50: "#1e1e24",
          200: "#31313a",
          300: "#383842",
          white: "#09090b",
          900: "#d9d9da",
        },
        text: {
          heading: "#d9d9da",
          body: "#bfbfbf",
          option: "#989da5",
        },
        secondary: {
          green: {
            400: "#3ccb7f",
          },
        },
        auxillary: {
          red: {
            400: "#c94a54",
          },
        },
      },
      fontFamily: {
        sans: ['"Reddit Sans"', "sans-serif"],
        patrick: ['"Patrick Hand"', "cursive"],
      },
    },
  },
  plugins: [tailwindScrollbar],
};
