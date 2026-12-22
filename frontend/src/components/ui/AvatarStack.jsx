import { AvatarGroup, Tooltip } from "@mui/material";
import Avatar from "./Avatar.jsx";

// Stack trip member avatars and expose overflow as a labelled count.
export default function AvatarStack({ members = [], max = 4 }) {
  return (
    <AvatarGroup
      max={max}
      aria-label={`${members.length} trip ${members.length === 1 ? "member" : "members"}`}
      sx={{
        justifyContent: "flex-end",
        "& .MuiAvatar-root": {
          width: 32,
          height: 32,
          fontSize: 12,
          borderColor: "background.paper",
        },
      }}
    >
      {members.map((member) => (
        <Tooltip
          key={member.userId || member.id}
          title={member.fullName || member.username || "Trip member"}
        >
          <Avatar
            user={{
              fullName: member.fullName,
              username: member.username,
              profilePicture: member.profilePicture,
            }}
            size={32}
          />
        </Tooltip>
      ))}
    </AvatarGroup>
  );
}
