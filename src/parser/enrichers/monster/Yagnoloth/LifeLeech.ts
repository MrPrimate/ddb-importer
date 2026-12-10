import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The touch's necrotic damage lands whatever the save; the save decides only whether the target's
 * hit point maximum is reduced, which is its own activity.
 */
export default class LifeLeech extends _MonsterFeatureSupport {

  get applies(): boolean {
    return (/\bThe target takes \d+ \(\d+d\d+(?: \+ \d+)?\) \w+ damage\b[^.]*\. The target must succeed on a DC \d+ \w+ saving throw, or its hit point maximum is reduced\b/i).test(this.text);
  }

  override async cleanup(): Promise<void> {
    if (!this.applies) return;
    const save = this.activities.find((activity) => activity.type === "save");
    if (save?.damage) save.damage = { ...save.damage, onSave: "full" };
  }

}
