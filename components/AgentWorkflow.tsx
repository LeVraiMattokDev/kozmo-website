"use client";
import { useEffect, useState } from "react";
import { Mascot } from "@kozmo/ui";
import { Play, Pause, RotateCcw } from "lucide-react";

const stages = [
  {
    title: "Give Nomi the brief",
    detail:
      "Prepare a small website launch: check the plan, build the page, and review the copy.",
  },
  {
    title: "Split the work",
    detail:
      "Atlas takes the code. Ada checks the requirements. Each task has its own owner.",
  },
  {
    title: "Follow each task",
    detail:
      "Separate task states show which work is running and which result is ready to review.",
  },
  {
    title: "Bring the results together",
    detail:
      "Nomi gathers the completed work into a response. You review the result and decide what comes next.",
  },
];
export function AgentWorkflow() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setReduced(query.matches);
      if (query.matches) setPlaying(false);
    };
    change();
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!playing || reduced) return;
    const timer = window.setInterval(
      () => setStep((value) => (value + 1) % stages.length),
      2500,
    );
    return () => window.clearInterval(timer);
  }, [playing, reduced]);
  return (
    <figure
      className="workflow-figure"
      data-stage={step}
      data-playing={playing}
    >
      <div className="workflow-toolbar">
        <span>Delegation illustration · example tasks</span>
        <div>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep(0);
            }}
            aria-label="Reset illustration"
          >
            <RotateCcw size={15} />
          </button>
          {!reduced && (
            <button type="button" onClick={() => setPlaying(!playing)}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? "Pause" : "Play illustration"}
            </button>
          )}
        </div>
      </div>
      <div className="workflow-map">
        <div className="workflow-lead">
          <Mascot size={70} />
          <span>
            <strong>Nomi</strong>
            <small>
              {step === 0
                ? "Receives your brief"
                : step === 3
                  ? "Returns the results"
                  : "Coordinates the tasks"}
            </small>
          </span>
        </div>
        <div className="workflow-branches" aria-hidden="true">
          <i />
          <i />
        </div>
        <div className="workflow-workers">
          {[
            { name: "Atlas", role: "Build the page", kind: "code" },
            { name: "Ada", role: "Check the requirements", kind: "research" },
          ].map((agent, index) => (
            <div
              className="workflow-worker"
              data-state={
                step === 0
                  ? "waiting"
                  : step === 3 || (step === 2 && index === 1)
                    ? "done"
                    : "running"
              }
              key={agent.name}
            >
              <Mascot kind={agent.kind} size={52} />
              <strong>{agent.name}</strong>
              <p>{agent.role}</p>
              <span className="workflow-state">
                {step === 0
                  ? "Waiting for assignment"
                  : step === 3 || (step === 2 && index === 1)
                    ? "Result ready"
                    : "Working"}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="workflow-steps" aria-label="Illustration steps">
        {stages.map((stage, index) => (
          <button
            key={stage.title}
            type="button"
            aria-current={step === index ? "step" : undefined}
            onClick={() => {
              setPlaying(false);
              setStep(index);
            }}
          >
            <span>{index + 1}</span>
            {stage.title}
          </button>
        ))}
      </div>
      <figcaption>
        <strong>{stages[step].title}</strong>
        <p>{stages[step].detail}</p>
        <small>
          This illustration does not run agents or connect to your accounts.
        </small>
      </figcaption>
    </figure>
  );
}
