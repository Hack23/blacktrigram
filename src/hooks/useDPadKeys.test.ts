import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useDPadKeys } from "./useDPadKeys";

describe("useDPadKeys", () => {
  let events: string[];
  const record = (event: KeyboardEvent): void => {
    events.push(`${event.type === "keydown" ? "+" : "-"}${event.key}`);
  };
  beforeEach(() => {
    events = [];
    window.addEventListener("keydown", record);
    window.addEventListener("keyup", record);
  });
  afterEach(() => {
    window.removeEventListener("keydown", record);
    window.removeEventListener("keyup", record);
  });

  it("holds two keys on a diagonal and only changes what differs", () => {
    const { result } = renderHook(() => useDPadKeys());
    result.current("up", "start");
    result.current("up-right", "start");
    result.current("right", "start");
    result.current(null, "end");
    expect(events).toEqual(["+w", "+d", "-w", "-d"]);
  });

  it("releases nothing when nothing is held", () => {
    const { result } = renderHook(() => useDPadKeys());
    result.current(null, "end");
    result.current(null, "start");
    expect(events).toEqual([]);
  });
});
