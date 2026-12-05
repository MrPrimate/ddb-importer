// The dice library's logging (vendor/dice-ddb-nice/log.mjs): through the host's logger when it
// gives one, else the console, and never failing the code that logs.
import { HOST } from "../../vendor/dice-ddb-nice/config.mjs";
import { log } from "../../vendor/dice-ddb-nice/log.mjs";

describe("dice library log", () => {
  afterEach(() => {
    HOST.logger = null;
    vi.restoreAllMocks();
  });

  it("writes prefixed messages to the console without a host logger", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    log.warn("texture missing", 1);
    expect(warn).toHaveBeenCalledWith("dice-ddb-nice | texture missing", 1);
  });

  it("writes through the host's logger, called as a method", () => {
    const seen: unknown[][] = [];
    const host = {
      name: "host",
      error(this: { name: string }, ...data: unknown[]) {
        seen.push([this.name, ...data]);
      },
    };
    HOST.logger = host;
    log.error("loading failed", "why");
    expect(seen).toEqual([["host", "dice-ddb-nice | loading failed", "why"]]);
  });

  it("falls back to the console when the host's logger throws", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    HOST.logger = {
      error: () => {
        throw new TypeError("not ready");
      },
    };
    expect(() => log.error("libWrapper is not active")).not.toThrow();
    expect(error).toHaveBeenCalledWith("dice-ddb-nice | libWrapper is not active");
  });
});
