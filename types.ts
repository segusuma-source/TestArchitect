
export enum TestFocus {
  MANUAL = "Manual Test Cases",
  AUTOMATION = "Automation Suggestions",
  API = "API Testing",
  E2E = "End-to-End Flow",
  TELECOM = "Telecom Billing / BSS"
}

export interface GeneratedContent {
  raw: string;
  isDummy?: boolean;
}

export interface Settings {
  hfToken: string;
  llmModel: string;
  imageModel: string;
}
