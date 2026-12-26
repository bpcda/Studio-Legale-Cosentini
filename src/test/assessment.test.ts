import { expect, it } from "vitest";
import { rankTopics, areas, keys, questions, consultationSummary, modelOutcome, assess, exposure, type Answer } from "@/lib/assessment";

it.each([[8,"debole"],[9,"rafforzare"],[15,"rafforzare"],[16,"strutturato"],[20,"strutturato"]] as const)("classifies %i points", (score,level)=>{
  const answers: Answer[] = Array.from({length:10},(_,i)=>score-2*i>=2?"Sì":score-2*i===1?"In parte":"No");
  const result = assess(answers);
  expect(result.title).toContain(level);
  expect(result.score).toBe(score);
  expect(result.gaps).toHaveLength(10-Math.floor(score/2));
});
it.each(["No","Non so"] as const)("prioritizes adoption when the answer is %s",answer=>{
  const result = assess([answer,...Array(9).fill("Sì")]);
  expect(result.score).toBe(18);
  expect(result.title).toContain("Adozione");
  expect(result.gaps[0].answer).toBe(answer);
});
it("counts selections independently of sector and orders all nine areas",()=>{
  const data = new FormData();
  data.set("sector","Manifattura");
  for (const id of ["sl","tr","tr","am","am","am"]) data.append(id,"on");
  expect(exposure(data).map(row=>row.percent)).toEqual([100,67,33,0,0,0,0,0,0]);
});

it("keeps the consultation summary separate from the statistics category", () => {
  const data = new FormData();
  questions.forEach((_, i) => data.set("q" + i, i ? "Sì" : "Non so"));
  data.set("includeStats", "on");
  expect(modelOutcome(data).category).toBe("adoption");
  expect(consultationSummary(data)).toContain("18/20");
  expect(consultationSummary(data)).toContain("Non so");
  expect(consultationSummary(data)).not.toContain("includeStats");
  data.set("q0", "Sì");
  expect(modelOutcome(data).category).toBe("structured");
});

it("includes only selected situations and stays within the message budget", () => {
  const data = new FormData();
  data.set("sector", "Manifattura");
  data.append("pa", areas.pa[1]);
  expect(consultationSummary(data)).toContain(areas.pa[1]);
  expect(consultationSummary(data)).not.toContain(areas.pa[2]);
  for (const key of keys) data.set(key, areas[key][1]);
  for (const key of keys) areas[key].slice(2).forEach(item => data.append(key, item));
  expect(consultationSummary(data).length + 2002).toBeLessThan(5000);
});

it("ranks only comparable samples and distinguishes missing from unknown controls", () => {
  const sample = questions.map(() => ({yes:10, partial:0, no:0, unknown:0}));
  sample[1] = {yes:0, partial:2, no:0, unknown:8};
  sample[8] = {yes:0, partial:2, no:8, unknown:0};
  const result = rankTopics(sample);
  expect(result.comparable).toBe(true);
  expect(result.rows[0]).toMatchObject({label:"Formazione", mean:0.2, no:8, total:10});
  expect(result.rows[1]).toMatchObject({mean:0.2, unknown:8});
  sample[0].yes = 11;
  expect(rankTopics(sample).comparable).toBe(false);
  const small = rankTopics(questions.map(() => ({yes:9, partial:0, no:0, unknown:0})));
  expect(small.comparable).toBe(false);
});
