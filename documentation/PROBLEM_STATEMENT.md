# Problem statement

A normal automated purchase usually supplies valid fields, waits for a loaded page and confirms once. A shopper might refresh while entering notes or retry after delayed feedback. A system can satisfy the scripted path while losing that shopper’s data.

Some faults depend on state across actions. A desktop form accepts two lines and a narrow viewport can display the payment button. When the same shopper pastes two lines *after* narrowing the window, the delivery form can silently drop one. Testing actions independently misses this interaction.

The engineering problem has two parts. First, which additional functional defects become observable when the budget includes combinations? Second, which optional actions can a developer remove and still observe the same defect? A controlled test store provides known behavior and repeatable starting conditions for both questions.
