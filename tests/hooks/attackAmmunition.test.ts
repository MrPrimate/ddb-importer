import { dropAmmunition } from "../../src/hooks/init/attackAmmunition";

const attack = (noAmmunition: boolean) => ({
  subject: { flags: { ddbimporter: { noAmmunition } } },
  ammunition: "arrows",
  rolls: [{ options: { ammunition: "arrows" } }],
});

describe("dropAmmunition", () => {
  it("leaves an unflagged attack's ammunition alone", () => {
    const config = attack(false);
    const dialog = { options: { ammunitionOptions: [{ value: "arrows" }] } };
    dropAmmunition(config, dialog);
    expect(config.ammunition).toBe("arrows");
    expect(config.rolls[0].options.ammunition).toBe("arrows");
    expect(dialog.options.ammunitionOptions).toHaveLength(1);
  });

  it("clears a flagged attack's ammunition and its dialog's choices", () => {
    const config = attack(true);
    const dialog = { options: { ammunitionOptions: [{ value: "arrows" }] } };
    dropAmmunition(config, dialog);
    expect(config.ammunition).toBe("");
    expect(config.rolls[0].options.ammunition).toBe("");
    expect(dialog.options.ammunitionOptions).toEqual([]);
  });
});
