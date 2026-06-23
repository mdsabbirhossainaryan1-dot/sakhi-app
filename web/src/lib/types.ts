export type User = {
  id: string;
  email: string;
  name: string;
  role: 'husband' | 'wife';
};

export type DashboardStats = {
  total_task: number;
  total_complete: number;
  this_month_task: number;
  this_month_complete: number;
  total_cancel_task: number;
  total_uncomplete: number;
  my_success?: number;
  partner_success?: number;
};

export type Task = {
  id: string;
  creator_id: string;
  creator_name: string;
  assigned_to: string;
  assigned_name: string;
  title: string;
  description: string;
  visibility: 'private' | 'public';
  status: 'pending' | 'completion_requested' | 'completed' | 'cancelled';
  cancelled_by: string;
  created_at: string;
  completed_at: string;
  cancelled_at: string;
  image_url: string;
};

export type ChatMessage = {
  id: string;
  sender_id: string;
  sender_name: string;
  message: string;
  created_at: string;
  file_name: string;
  file_type: string;
  has_file: number;
};

export type NotificationItem = { id: string; task_id: string; title: string; body: string; created_at: string };

export type Profile = {
  user_id: string;
  full_name: string;
  phone: string;
  address: string;
  date_of_birth: string;
  education: string;
  skills: string;
  work_experience: string;
  emergency_contact: string;
  blood_group: string;
  medical_note: string;
  photo_url: string;
  updated_at: string;
};

export type ProfileFile = { id: string; user_id: string; file_name: string; file_type: string; file_url: string; created_at: string };

export type ProfileItem = {
  id: string;
  user_id: string;
  title: string;
  item_type: 'text' | 'image' | 'file';
  text_value: string;
  file_name: string;
  file_url: string;
  created_at: string;
};
