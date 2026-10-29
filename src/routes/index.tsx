import { createFileRoute } from "@tanstack/react-router";

import { ShortsStudio } from "@/components/studio/ShortsStudio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stickstory — Free stickman history Shorts generator" },
      {
        name: "description",
        content:
          "Type a history topic and get a 30-second stickman YouTube Short with costumes, voice-over and bold captions. Download as MP4, free.",
      },
      { property: "og:title", content: "Stickstory — Free stickman history Shorts generator" },
      {
        property: "og:description",
        content: "Turn any history topic into a stickman YouTube Short with voice and captions. Free MP4 download.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <ShortsStudio />;
}
