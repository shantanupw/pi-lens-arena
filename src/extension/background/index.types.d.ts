export interface CreateVideoActivityParams {
  videoId: string;
  lastVisitedAtSecond: number;
}


export interface CreateVideoActivityResponse {
  success: boolean;
  statusCode: number;
  data: VideoActivity;
}

export interface VideoActivity {
  _id: string;
  videoId: string;
  userId: string;
  isPyqInProgress: boolean;
  isAiQuizInProgress: boolean;
  lastVisitedAtSecond: number;
  channel: string;
  title: string;
  duration: string;
}
