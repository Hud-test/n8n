// Loaded with `node --import ./hud-init.js`, so that Hud starts before Express and the app.
import * as hud from 'hud-sdk/setup';

hud.register({ includeModules: [] });

// Without HUD_KEY, Hud logs an error and turns itself off. The app still runs.
void hud.initSession(process.env.HUD_KEY, process.env.HUD_SERVICE ?? 'demo-shop');
