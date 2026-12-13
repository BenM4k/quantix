import type { MemberWithUser } from "@/dal/user/queries";
import type { Invitation } from "@/services/drizzle/schemas";
import type {
  InviteUserInput,
  UpdateUserProfileInput,
} from "@/lib/schemas/user";

export interface UsersClientProps {
  companyId: string;
  members: MemberWithUser[];
  totalMembers: number;
  invitations: Invitation[];
  userRole: string;
}

export const DEFAULT_INVITE_USER: InviteUserInput = {
  email: "",
  role: "staff",
};

export const DEFAULT_PROFILE_FORM: UpdateUserProfileInput = {
  memberId: "",
  name: "",
  imageUrl: null,
};

