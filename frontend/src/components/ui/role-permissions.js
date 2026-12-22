export const rolePermissions = {
  owner: {
    editTrip: true,
    deleteTrip: true,
    inviteMember: true,
    changeRoles: true,
    removeMember: true,
    recordContribution: true,
  },
  manager: {
    editTrip: true,
    deleteTrip: false,
    inviteMember: true,
    changeRoles: false,
    removeMember: true,
    recordContribution: true,
  },
  treasurer: {
    editTrip: false,
    deleteTrip: false,
    inviteMember: false,
    changeRoles: false,
    removeMember: false,
    recordContribution: true,
  },
  member: {
    editTrip: false,
    deleteTrip: false,
    inviteMember: false,
    changeRoles: false,
    removeMember: false,
    recordContribution: false,
  },
};

export function canRole(role, action) {
  return rolePermissions[role]?.[action] === true;
}
