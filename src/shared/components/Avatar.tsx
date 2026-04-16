import React from "react";
import person from "../../../icons/person.svg";

interface AvatarProps {
  size?: number;
  className?: string;
}

/**
 * Renders a circular avatar with the person.svg centered inside.
 * @param size - Diameter of the avatar in pixels (default: 40)
 * @param className - Optional className for custom styling
 */
const Avatar: React.FC<AvatarProps> = ({ size = 40, className = "" }) => {
  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "#B3B3BC",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <img
        src={person}
        alt="Default Avatar"
        style={{
          width: size * 0.6,
          height: size * 0.6,
          objectFit: "contain",
        }}
        draggable={false}
      />
    </div>
  );
};

export default Avatar;
