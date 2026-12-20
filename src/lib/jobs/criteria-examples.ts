import type { OfferCategory } from "@/lib/api/offers";

/** Things a client can check with a yes or a no. Shown as chips under the acceptance criteria. */
export const CRITERIA_EXAMPLES: Record<OfferCategory, readonly string[]> = {
  WEB_DEVELOPMENT: ["Works on mobile 390px", "Deployed to a staging URL", "Source code in a Git repository"],
  MOBILE_DEVELOPMENT: ["Runs on iOS and Android", "Test build shared with me", "Source code in a Git repository"],
  DESIGN: ["Logo in SVG, PNG and PDF", "Two color variations", "Brand guide with fonts and colors"],
  WRITING: ["1,500 words ± 10%", "Original, passes a plagiarism check", "Two rounds of edits included"],
  MARKETING: ["Plan with goals and dates", "Ten posts ready to publish", "Report with results by channel"],
  VIDEO: ["Final video in 1080p MP4", "Subtitles in an SRT file", "Music licensed for commercial use"],
  MUSIC: ["Master in WAV and MP3", "Separate track for each instrument", "Rights for commercial use"],
  DATA: ["Clean dataset in CSV", "Steps to reproduce the results", "Dashboard with the agreed metrics"],
  OTHER: ["All files in editable formats", "Instructions to use the result", "Delivered in English"],
};
