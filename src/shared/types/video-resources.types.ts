export interface VideoResourceChapter {
  qbgChapterId: string;
  qbgChapterName: string;
  fileLink: string;
}

export interface VideoResourceCategory {
  category: string;
  icon: string;
  chapters: VideoResourceChapter[];
}

export interface AdditionalResourceItem {
  title: string;
  displayOrder: number;
  icon: string;
  pdfUrl: string;
}

export interface AdditionalResourceSection {
  sectionName: string;
  /** Section-level icon when items in `data` are absent or have no icon */
  icon?: string;
  data: AdditionalResourceItem[];
}

export interface VideoResourceData {
  _id: string;
  videoId: string;
  videoUrl: string;
  summary: string;
  relatedContents: VideoResourceCategory[];
  additionalResources: AdditionalResourceSection[];
  createdAt: string;
  updatedAt: string;
}

export interface VideoResourceResponse {
  success: boolean;
  statusCode: number;
  data: VideoResourceData;
}
