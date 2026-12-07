
// these are non-compliant monsters that currently don't meet parsing requirements

import { utils } from "../../lib/_module";
import DDBDescriptions from "../lib/DDBDescriptions";


function isAttack({ activity, classification = null, type = null }:
{ activity: I5eActivity; classification?: string | null; type?: string | null;
}) {
  if (activity.type !== "attack") return false;
  if (classification && activity.attack?.type?.classification !== classification) return false;
  if (type && activity.attack?.type?.value !== type) return false;

  return true;
}

function hasAttackActivity(item: I5eMonsterItem) {
  if (!("activities" in item.system)) return false;
  return Object.values(item.system.activities).some((activity) => isAttack({
    activity,
    classification: "weapon",
  }));

}

/**
 * Does a creature trait's scope ("weapon", "unarmed", an attack's name, "" for every attack) cover
 * this attack item? Named attacks match on the item's name without its parenthetical, in the
 * singular or plural ("Slam attacks", "flensing knives attacks").
 */
function inMagicalAttackScope(item: I5eMonsterItem, scope: string): boolean {
  const name = item.name.toLowerCase().split(" (")[0].trim();
  if (scope === "unarmed") return name === "unarmed strike";
  if (scope === "" || scope === "weapon") return item.type === "weapon" || hasAttackActivity(item);
  const isAttack = item.type === "weapon"
    || ("activities" in item.system && Object.values(item.system.activities).some((activity) => activity.type === "attack"));
  if (!isAttack) return false;
  return [name, `${name}s`, `${name}es`, name.replace(/fe?$/, "ves")].includes(scope);
}

/**
 * Applies a creature's "weapon attacks are magical" traits (Magic Weapons, Angelic Weapons, "its
 * Slam attacks are magical") to the attack items they cover, so their damage overcomes resistance
 * to nonmagical attacks.
 */
function applyMagicalAttackTraits(monster: I5eMonsterData) {
  const scopes = new Set<string>();
  if (monster.items.some((item) => item.name === "Magic Weapons")) scopes.add("weapon");
  for (const item of monster.items) {
    const text = utils.stripHtml(`${item.system.description?.value ?? ""}`);
    DDBDescriptions.magicalAttackScopes(text).forEach((scope) => scopes.add(scope));
  }
  if (scopes.size === 0) return;
  for (const item of monster.items) {
    if (![...scopes].some((scope) => inMagicalAttackScope(item, scope))) continue;
    item.system.properties = utils.addToProperties(item.system.properties, "mgc");
    foundry.utils.setProperty(item, "flags.midiProperties.magicdam", true);
  }
}

// these are temporary work arounds till parsing is fixed.
export function specialCases(monster: I5eMonsterData) {
  applyMagicalAttackTraits(monster);

  switch (monster.name) {
    case "Living Blade of Disaster": {
      monster.items.forEach(function (this: I5eMonsterItem[], item, index) {
        if (item.name === "Preemptive Strike") {
          foundry.utils.setProperty(this[index], "flags.midi-qol.reactionCondition", "false");
        }
      }, monster.items);
      break;
    }
    // no default
  }

  return monster;

}
