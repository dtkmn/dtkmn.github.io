import zap from "@/assets/projects/mcp-zap-server.webp";
import bridge from "@/assets/projects/mcp-gateway-core.webp";
import stopwatch from "@/assets/projects/rtb-ingress-benchmark.webp";
import recorder from "@/assets/projects/loopwright.webp";
import coffee from "@/assets/projects/spring-boot-playground.webp";
import telescope from "@/assets/projects/astraform.webp";

interface ProjectFolder {
  folder: string;
  story: string;
  subtitle?: string;
  websiteLabel?: string;
  illustration?: ImageMetadata;
}

export const projectFolders: Record<string, ProjectFolder> = {
  "mcp-zap-server": {
    folder: "ZAP",
    subtitle: "ZAP for AI Agents",
    illustration: zap,
    story: "I can ask my coding assistant what ZAP found in my app. The interesting question for me is how much it should be allowed to do on my behalf.",
  },
  "mcp-gateway-core": {
    folder: "GATEWAY",
    subtitle: "MCP Tool Governance",
    illustration: bridge,
    story: "Who gets to use which tools? I wrote a Java library so different MCP servers can share the same rules and explain why a request was allowed or denied.",
  },
  "rtb-ingress-benchmark": {
    folder: "RTB",
    subtitle: "HTTP & Kafka Performance",
    websiteLabel: "View results",
    illustration: stopwatch,
    story: "I started with a race between Java and Go. Now I have eight ways to handle a bid request and three places to stop the clock.",
  },
  loopwright: {
    folder: "LOOP",
    subtitle: "AI Answer Flight Recorder",
    illustration: recorder,
    story: "When an AI changes its answer on the third try, I want to see the first two. Loopwright keeps the drafts, the evidence and the checks in one place.",
  },
  "java-seedworks": {
    folder: "JAVA",
    subtitle: "Spring Boot Starters",
    illustration: coffee,
    story: "I got tired of setting up the same database, tests and containers for every Spring service. Java Seedworks gives me a starting point for the next one.",
  },
  "agent-nexus": {
    folder: "NEXUS",
    story: "When one agent needs help, who can it ask? I built a graph to see which agents can hand work to each other.",
  },
  astraform: {
    folder: "ASTRA",
    subtitle: "AI Agent Simulation Platform",
    illustration: telescope,
    story: "If a bank gets faster at answering requests, who ends up waiting longer? I’m building Astraform to find out how a change to an AI system affects the people using it.",
  },
};
