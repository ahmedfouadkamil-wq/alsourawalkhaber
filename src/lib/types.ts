export type UserRole = 'visitor' | 'editor' | 'super_admin';
export type ProfileStatus = 'active' | 'suspended';
export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export type Profile = {
  id: string;
  email: string;
  display_name: string;
  role: UserRole;
  status: ProfileStatus;
  created_at: string;
  updated_at: string;
};

export type SiteSettings = {
  id: boolean;
  instagram_url: string;
  facebook_url: string;
  contact_email: string;
  updated_by: string | null;
  updated_at: string;
};

export type Article = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author_name: string;
  author_bio: string;
  image_url: string;
  image_caption: string;
  source: string;
  reading_time: number;
  published_at: string;
  is_published: boolean;
  is_featured: boolean;
  is_breaking: boolean;
  is_demo: boolean;
  approval_status: ApprovalStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ArticleInput = Omit<Article, 'id' | 'created_by' | 'created_at' | 'updated_at'>;

export type Author = {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatar_url: string;
  created_by: string | null;
  created_at: string;
};

export type NewsletterSubscriber = {
  id: string;
  email: string;
  created_at: string;
};
