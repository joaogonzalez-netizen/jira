import test from "node:test";
import assert from "node:assert/strict";
import { isBacklogItem, isSellerStoryOrSpike, deliveryTargets, startWeekFor } from "./seller-backlog.js";

const story = { key: "SELLER-1", project: "STL Seller", type: "Story", status: "Backlog" };

test("story e spike do Seller em aberto, fora do Gantt e das filas, entram no backlog", () => {
  assert.equal(isBacklogItem(story, undefined, false), true);
  assert.equal(isBacklogItem({ ...story, type: "Spike" }, { roadmapLane: null, startWeek: null }, false), true);
});

test("tarefa, bug, outro projeto, concluído e cancelado ficam de fora", () => {
  assert.equal(isBacklogItem({ ...story, type: "Task" }, undefined, false), false);
  assert.equal(isBacklogItem({ ...story, type: "Bug" }, undefined, false), false);
  assert.equal(isBacklogItem({ ...story, project: "STLFLIX" }, undefined, false), false);
  assert.equal(isBacklogItem({ ...story, status: "Done" }, undefined, false), false);
  assert.equal(isBacklogItem({ ...story, stage: "Concluído" }, undefined, false), false);
  assert.equal(isBacklogItem({ ...story, status: "Cancelado" }, undefined, false), false);
});

test("já no Gantt ou numa fila não é backlog", () => {
  assert.equal(isBacklogItem(story, { roadmapLane: "STL Seller", startWeek: 0 }, false), false);
  assert.equal(isBacklogItem(story, undefined, true), false);
});

test("semana 0 de startWeek vale como agendado", () => {
  assert.equal(isBacklogItem(story, { roadmapLane: "STL Seller", startWeek: 0 }, false), false);
});

test("só stories e spikes do Seller", () => {
  assert.equal(isSellerStoryOrSpike({ project: "STL Seller", type: "História" }), true);
  assert.equal(isSellerStoryOrSpike({ project: "STL Seller", type: "Epic" }), false);
  assert.equal(isSellerStoryOrSpike(null), false);
});

test("destinos vão da semana atual até depois das semanas mostradas", () => {
  const t = deliveryTargets(2);
  assert.deepEqual(t.map((x) => x.label), ["Esta semana", "Próxima semana", "Em 2 semanas", "Depois"]);
  assert.deepEqual(t.map((x) => x.endWeek), [0, 1, 2, 3]);
});

test("a barra começa duration-1 semanas antes do fim", () => {
  assert.equal(startWeekFor(0, 2), -1);
  assert.equal(startWeekFor(3, 2), 2);
  assert.equal(startWeekFor(1, 0), 1);
});
