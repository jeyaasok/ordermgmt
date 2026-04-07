export interface ApiEnvelope<T> {
  view: string;
  data: T;
  message?: string;
}
