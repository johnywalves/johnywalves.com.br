---
title: Vitorian Wars — Dieselpunk Card Game
description: A nationalist contest set in a fictional Europe where the Great War never ended, combining grid tactics, diesel logistics and archaic nobility
date: 2026-04-01 19:57:08 -0300
tags:
  - Dieselpunk
  - TCG
  - War Propaganda
  - Strategy
---

My love for video games is what led me into development. Now I'm going to channel that energy into building a complete card game from scratch! In this series, we'll go together from the initial idea to the first playable version, with a single player mode (against the CPU), art and simple animations

## Welcome to the Grand Theater of Nations

In Vitorian Wars, you take on the role of a Commander in a world where diesel engines and fire magic collide in epic battles. Command your army, manage your resources and outsmart your opponents in this tactical card game set in a war propaganda aesthetic.

## 1. The Battlefield (4x5 Grid)

The board is divided into a grid of 4 rows and 5 columns:

| Row | Position          | Description         |
| --- | ----------------- | ------------------- |
| 4   | Opponent's Rear   | Enemy General Staff |
| 3   | Opponent's Front  | Enemy front line    |
| 2   | My Front          | Your front line     |
| 1   | My Rear           | Your General Staff  |

**Command Area:** Located beside the board, it holds:

- Your Sovereign
- Defense Pile (5 cards)
- Field Condition

![Drawing showing the composition of the battlefield](/figures/card_game_react_battlefield.svg "Battlefield")

## 2. Game Components

### State Cards

**Sovereign (Commander):** Your personal avatar. It defines:

- The Color Identity of your deck
- Special abilities (Sovereign's Fury)

**Units:** They represent your troops:

- **Infantry:** Ground troops
- **Armored:** Tanks and heavy vehicles
- Each unit has: Attack, Defense and Level

**Orders (Spells):** Instant tactical commands played from your hand or activated via _Burst_.

**Artifacts (Equipment):** Permanent cards that strengthen units through the Link (Pairing) mechanic.

## 3. Logistics and Value: The Diesel Economy

### Supply Convoy (Resource Deck)

Use a 10-card resource deck, with the composition of your choice

**Channel:** At the start of each turn, place the top card of the convoy into your Resource Area.

### Resource Types

Always remember to manage your logistics icons

| Icon | Type     | Main Use                                      |
| ---- | -------- | --------------------------------------------- |
| [P]  | Personnel | Recruiting and moving troops                 |
| [S]  | Supplies | Fuel, ammunition and machine activation       |

### Logistics Actions

- **Exhaust (Tap):** Rotate the card 90° to pay costs
- **Mobilize:** Exhaust the cards listed on the card to place a card on the battlefield
- **Recycle:** Put a resource at the bottom of the deck for immediate bonuses
- **Burn Out:** If your resource deck runs out, you lose your next turn
- **Upkeep:** Elite Units (Level 5+) require exhausting 1 [S] per turn or they are destroyed.

## 4. Keywords

### Positioning and Mobility

| Keyword     | Effect                                                    |
| ----------- | --------------------------------------------------------- |
| Brute       | Cannot change rows                                        |
| Light       | Moves between rows at no [P] cost                         |
| Heavy       | Moves at a cost of [P] + [S]                              |
| Swift       | Does not tap after attacking                              |
| Pioneer     | Can attack on the same turn it was mobilized              |
| Ganking     | Can move to an adjacent column to reinforce combat        |

### Combat and Defense

| Keyword            | Effect                                                         |
| ------------------ | -------------------------------------------------------------- |
| Entrench           | Must be attacked before the Sovereign (mandatory block)        |
| Piercing Ammo      | Excess damage hits the enemy Defense Pile                      |
| Bayonet Charge     | Immediate attack at an additional cost of 1 [P]                |
| Reactive Armor     | Exhaust 1 [S] to double defense in combat                      |
| Flanking           | -1/-1 to the defender if you have an ally in the adjacent column |

## 5. Engagement Protocol (Combat)

Combat in Vitorian Wars is not just comparing numbers; it's a sequence of logistical decisions:

### Combat Step by Step

1. **Offensive Declaration**

   - Choose a ready unit in your Front line
   - Declare an attack against a unit in the same column or against the Sovereign

2. **Fire Window (Chain of Command)**

   - Both players can play Orders or activate abilities
   - Actions form a stack (last in, first to resolve)

3. **Support Barrage**

   - Units in the Rear can exhaust 1 [S] to add their Attack to the Front-line unit in front of them

4. **Damage Resolution**

   - Damage is calculated simultaneously
   - Attack > Defense = destruction
   - Tie = Mutual Destruction

5. **Burst Reaction (if attacking the Sovereign)**

   - Reveal the top card of the Defense Pile
   - If it has Burst, activate it for free

## 6. Flanking: Advanced Tactics

### Activation Condition

When declaring an attack against a unit, you have another allied unit in an **adjacent** column (left or right).

### Effect

The defending unit suffers **-1/-1** (loses 1 Attack and 1 Defense) during combat.

### Strategy

- Essential for defeating units with **Entrench**
- Works perfectly with **Ganking** units
- Encourages strategic distribution across the board (avoid concentrating troops)

### Example

- Your **Sultan-MK IV Tank** (Column 3) attacks
- Your **Trench Infantry** (Column 2) is adjacent
- The enemy defender gets -1/-1, making it easier to destroy

## 7. Deck Structure

### Composition

| Component       | Quantity                              |
| --------------- | ------------------------------------- |
| Sovereign       | 1 card (defines color/identity)       |
| Maneuver Deck   | 50 cards (max. 4 copies per card)     |
| Defense Pile    | 5 cards from the top (random)         |
| Supply Convoy   | 10 resource cards                     |

### Mulligan

- Only **one** redeploy allowed
- Put your current hand at the bottom of the deck
- Draw 5 new cards

## 7. Commander and Deck Colors

The color system in Vitorian Wars is fundamental to the identity of the dieselpunk nations and defines the strategic archetypes of each deck. Inspired by the "Color Identity" concept from Magic: The Gathering, colors are tied to the Sovereign (Commander), which limits which cards can be included in the deck.

**Deckbuilding Limitation**: A deck must be built using only the colors of your Sovereign's identity, except for the additional colors.

### 1. Scarlet Red (The Steel Sultanate)

- **Theme**: Industrial power, factory chimneys and unstoppable offensive.
- **Archetype**: Mass Offensive and Breakthrough.
- **Strategy**: Focuses on units with Bayonet Charge (they attack the turn they enter) and Piercing Ammo, which deals direct damage to the enemy Sovereign's Defense Pile when destroying defenders.
- **Key Mechanic**: Heavy reliance on Supplies [S] resources to feed diesel engines and heavy cannons.

### 2. Imperial Blue (The Federation of the Skies)

- **Theme**: Aerial aristocracy, technological superiority and flying mages.
- **Archetype**: Aerial Mobility and Precision.
- **Strategy**: Uses the Light and Swift keywords, letting units change rows on the 4x5 grid at no cost and attack without tapping.
- **Key Mechanic**: Use of Aerial Spotters to perform Long-Range attacks directly on the Sovereign, ignoring short-range defenders.

### 3. Ivory White (The Dominion of the Sacred Order)

- **Theme**: Religious nationalism, purity of the State and defense of the capital.
- **Archetype**: Static Defense and Fortification.
- **Strategy**: Centered on units with Entrench (mandatory blockers) and Reactive Armor, which increases defense during an Engagement.
- **Key Mechanic**: Has the best Burst Orders in the Defense Pile, activating free protections when the Sovereign is attacked.

### 4. Moss Green (The Legion of the Rajs)

- **Theme**: Colonial resilience and war of attrition.
- **Archetype**: Logistics and Elite Units.
- **Strategy**: Focused on Heavy and Brute units with high defense values that dominate the battlefield for long periods.
- **Key Mechanic**: Uses Rationing to Recycle Personnel [P] and Supplies resources from the discard pile back into the logistics deck, avoiding Burn Out.

### Additional Colors

- **Gold (The Royal Guard)**: Rare or elite cards that may require high color or logistics costs.
- **Gray (Neutral Labor)**: Militias and basic equipment with no strong national identity, usable in any deck.

## 9. Sovereign's Fury (Climax Mechanic)

For each card removed from your Defense Pile, place a marker on your Sovereign; it will gain one of the Fury abilities:

- **+1 Attack** in combat resolutions
- **Cost reduction** reduces ability costs by 1 [P] for each card removed

The more pressure it's under, the more dangerous your Commander becomes!

## Tips for Beginners

1. **Manage your resources:** Keep an eye on the Supply Convoy to avoid Burn Out
2. **Use Flanking:** It's the key to breaking strong defenses
3. **Spread out your troops:** Don't concentrate everything in the same column
4. **Protect your Defense Pile:** The more cards removed, the more vulnerable your Sovereign
5. **Combine Ganking + Flanking:** Set up surprise attacks in a single turn

**Prepare your troops, Commander. The theater of war awaits!**

![A process drawing with descriptions of each step](/figures/card_game_react_flow.svg "Game Loop")
