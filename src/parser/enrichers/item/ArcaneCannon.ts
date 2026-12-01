import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Arcane Cannon (Explorer's Guide to Wildemount): an action to aim, an action to fire, then 5 minutes
 * to recharge. The parser builds one save per shot from the bold option names, without their areas or
 * half damage on a success, and with the recharge as their duration. Acid Jet and Fire Jet are
 * 300 by 5 foot lines; Frost Shot and Lightning Shot are 30 and 20 foot spheres placed up to 1,200
 * feet away; Poison Spray is a 60-foot cone. Acid keeps burning (2d10 at the start of each turn until
 * washed off), frost slows by 10 feet and poison poisons, both for a minute with a save at the end of
 * each turn.
 */
export default class ArcaneCannon extends DDBEnricherData {

  static SHOTS: Record<string, { template: Partial<I5eActivityTarget["template"]>; range?: string; condition?: string; duration?: string }> = {
    "Acid Jet": { template: { type: "line", size: "300", width: "5" } },
    "Fire Jet": { template: { type: "line", size: "300", width: "5" }, condition: "The fire ignites flammable objects in the area that aren't being worn or carried" },
    "Frost Shot": { template: { type: "sphere", size: "30" }, range: "1200", duration: "1" },
    "Lightning Shot": { template: { type: "sphere", size: "20" }, range: "1200", condition: "Creatures wearing metal armor have Disadvantage on the save" },
    "Poison Spray": { template: { type: "cone", size: "60" }, duration: "1" },
  };

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          const shot = ArcaneCannon.SHOTS[activity.name ?? ""];
          if (!shot) continue;
          const save = activity as I5eSaveActivity;
          // fresh objects: the parser's activities can share their target, range and duration
          save.activation = {
            type: "action",
            value: 1,
            condition: ["After an action to aim it; it then recharges for 5 minutes", shot.condition].filter(Boolean).join(". "),
            override: true,
          } as I5eActivity["activation"];
          save.range = shot.range
            ? { value: shot.range, units: "ft", special: "", override: true } as I5eActivity["range"]
            : { value: null, units: "self", special: "", override: true } as I5eActivity["range"];
          save.target = {
            override: true,
            prompt: true,
            affects: { count: "", type: "creature", choice: false, special: "" },
            template: { count: "1", contiguous: false, width: "", height: "", units: "ft", ...shot.template },
          } as I5eActivity["target"];
          save.duration = shot.duration
            ? { value: shot.duration, units: "minute", special: "", override: true } as I5eActivity["duration"]
            : { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
          save.damage = { ...save.damage, onSave: "half" };
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Arcane Cannon: Acid",
        activityMatch: "Acid Jet",
        options: {
          transfer: false,
          durationSeconds: null,
          description: "You take [[/damage 2d10 acid]] at the start of each of your turns. You can end this by using your action to wash off the acid with a pint or more of water.",
        },
      },
      {
        name: "Arcane Cannon: Frost",
        activityMatch: "Frost Shot",
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("-10"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Your speed is reduced by 10 feet. Repeat the Constitution saving throw at the end of each of your turns, ending the effect on a success.",
        },
      },
      {
        name: "Arcane Cannon: Poisoned",
        activityMatch: "Poison Spray",
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Poisoned. Repeat the Constitution saving throw at the end of each of your turns, ending the effect on a success.",
        },
      },
    ];
  }

}
