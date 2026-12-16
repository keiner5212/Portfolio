import { FIELD } from "./constants";
import {
    BOUNCE,
    HEAT_BASE,
    HEAT_STRESS,
    WRAP,
    FieldNode,
    LinkList,
    ParticlePool,
    PulseList,
    ShockwaveList,
} from "./model";
import type { FieldState } from "./model";

export interface PointerState {
    x: number;
    y: number;
    vx: number;
    vy: number;
    active: boolean;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const clamp = (value: number, min: number, max: number) =>
    value < min ? min : value > max ? max : value;

const hash = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
};

export function createField(width: number, height: number, mobile: boolean): FieldState {
    const area = Math.max(1, width * height);
    const count = Math.round(
        clamp(
            area / (mobile ? FIELD.nodeAreaMobile : FIELD.nodeAreaDesktop),
            mobile ? FIELD.nodesMinMobile : FIELD.nodesMinDesktop,
            mobile ? FIELD.nodesMobile : FIELD.nodesDesktop,
        ),
    );
    const nodes: FieldNode[] = [];
    for (let i = 0; i < count; i++) {
        const node = new FieldNode(FIELD.trailSamples);
        node.r =
            FIELD.radiusMin +
            Math.pow(Math.random(), FIELD.radiusPower) * (FIELD.radiusMax - FIELD.radiusMin);
        node.x = rand(node.r, Math.max(node.r, width - node.r));
        node.y = rand(node.r, Math.max(node.r, height - node.r));
        node.speed = rand(FIELD.speedMin, FIELD.speedMax);
        node.theta = rand(0, Math.PI * 2);
        node.twinkleRate = rand(FIELD.twinkleRateMin, FIELD.twinkleRateMax);
        node.twinklePhase = rand(0, Math.PI * 2);
        node.baseAlpha = rand(FIELD.baseAlphaMin, FIELD.baseAlphaMax);
        node.kind = Math.random() < 0.5 ? BOUNCE : WRAP;
        nodes.push(node);
    }

    return {
        nodes,
        particles: new ParticlePool(mobile ? FIELD.particlesMobile : FIELD.particlesDesktop),
        links: new LinkList(FIELD.maxLinks),
        pulses: new PulseList(FIELD.maxPulses),
        shockwaves: new ShockwaveList(FIELD.maxShockwaves),
        bonds: new Float32Array(count * count),
        snapped: new Uint8Array(count * count),
        width,
        height,
        time: 0,
        ambientTimer: 0,
        emitAccumulator: 0,
        mobile,
    };
}

export function stepField(state: FieldState, dt: number, pointer: PointerState): void {
    state.time += dt;
    const time = state.time;
    const { nodes, particles, links, pulses, shockwaves, bonds, snapped } = state;
    const width = state.width;
    const height = state.height;
    const decay = Math.exp(-FIELD.impulseDecay * dt);
    const stressDecay = Math.exp(-FIELD.stressDecay * dt);
    const pointerRadius = FIELD.pointerRadius;
    const pointerRadiusSq = pointerRadius * pointerRadius;
    const pointerCore = FIELD.pointerCore;

    shockwaves.update(dt, FIELD.shockwaveLife);

    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        node.x += (Math.cos(node.theta) * node.speed + node.ix) * dt;
        node.y += (Math.sin(node.theta) * node.speed + node.iy) * dt;
        node.ix *= decay;
        node.iy *= decay;
        node.stress *= stressDecay;

        node.trailTimer += dt;
        if (node.trailTimer >= FIELD.trailInterval) {
            node.trailTimer = 0;
            node.pushTrail(node.x, node.y);
        } else if (node.trailLen > 0) {
            const head = node.trailHead;
            node.trailX[head] = node.x;
            node.trailY[head] = node.y;
        }

        let hoverTarget = 0;
        if (pointer.active) {
            const dx = node.x - pointer.x;
            const dy = node.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < pointerRadiusSq) {
                const dist = Math.sqrt(distSq) || 1;
                const falloff = 1 - dist / pointerRadius;
                const force = falloff * falloff;
                if (dist < pointerCore) {
                    node.ix += (dx / dist) * FIELD.repel * force * dt;
                    node.iy += (dy / dist) * FIELD.repel * force * dt;
                } else {
                    node.ix -= (dx / dist) * FIELD.attract * force * dt;
                    node.iy -= (dy / dist) * FIELD.attract * force * dt;
                }
                if (falloff > hoverTarget) hoverTarget = falloff;
                node.stress = Math.max(node.stress, falloff * 0.25);
            }
        }

        for (let s = 0; s < shockwaves.count; s++) {
            const dx = node.x - shockwaves.x[s];
            const dy = node.y - shockwaves.y[s];
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const ring = shockwaves.age[s] * FIELD.shockwaveSpeed;
            const offset = Math.abs(dist - ring);
            if (offset < FIELD.shockwaveBand) {
                const strength = (1 - offset / FIELD.shockwaveBand) * FIELD.shockwaveForce;
                node.ix += (dx / dist) * strength * dt;
                node.iy += (dy / dist) * strength * dt;
                const glow = 0.7 * (1 - offset / FIELD.shockwaveBand);
                if (glow > hoverTarget) hoverTarget = glow;
                node.stress = Math.max(node.stress, 0.9 * (1 - offset / FIELD.shockwaveBand));
            }
        }

        node.hover += (hoverTarget - node.hover) * Math.min(1, FIELD.hoverEase * dt);

        const targetScale = 1 + node.hover * FIELD.hoverScale;
        node.scaleV +=
            (-FIELD.springStiffness * (node.scale - targetScale) - FIELD.springDamping * node.scaleV) * dt;
        node.scale += node.scaleV * dt;

        node.fade = Math.min(1, node.fade + dt / FIELD.fadeInTime);
        node.alpha =
            node.baseAlpha *
            node.fade *
            (1 -
                FIELD.twinkleDepth +
                FIELD.twinkleDepth * Math.sin(time * node.twinkleRate + node.twinklePhase));

        // A node that leaves through an edge either bounces off it or, for half
        // of them, reappears at the opposite edge still heading out, so the
        // field flows instead of blinking; a corner always sends it back in a
        // random direction
        const outX = node.x < -node.r || node.x > width + node.r;
        const outY = node.y < -node.r || node.y > height + node.r;
        if (outX && outY) {
            node.x = clamp(node.x, node.r, width - node.r);
            node.y = clamp(node.y, node.r, height - node.r);
            node.theta = rand(0, Math.PI * 2);
            node.ix = 0;
            node.iy = 0;
            node.fade = 0;
            node.scaleV -= 0.9;
        } else if (node.kind === BOUNCE) {
            // A reflection mirrors the whole velocity: the direction angle and
            // the impulse it carries
            if (node.x < node.r) {
                node.x = node.r;
                node.theta = Math.PI - node.theta;
                node.ix = -node.ix;
                node.scaleV -= 0.9;
            } else if (node.x > width - node.r) {
                node.x = width - node.r;
                node.theta = Math.PI - node.theta;
                node.ix = -node.ix;
                node.scaleV -= 0.9;
            }
            if (node.y < node.r) {
                node.y = node.r;
                node.theta = -node.theta;
                node.iy = -node.iy;
                node.scaleV -= 0.9;
            } else if (node.y > height - node.r) {
                node.y = height - node.r;
                node.theta = -node.theta;
                node.iy = -node.iy;
                node.scaleV -= 0.9;
            }
        } else {
            if (outX) {
                node.x = node.x < 0 ? width + node.r : -node.r;
                node.trailLen = 0;
                node.fade = 0;
            }
            if (outY) {
                node.y = node.y < 0 ? height + node.r : -node.r;
                node.trailLen = 0;
                node.fade = 0;
            }
            // a node that reappeared keeps its heading: the threads to the
            // nodes it left behind are released without the recoil of a snap
            if (outX || outY) {
                for (let j = 0; j < nodes.length; j++) {
                    if (j === i) continue;
                    const pair = i < j ? i * nodes.length + j : j * nodes.length + i;
                    if (bonds[pair] > 0) snapped[pair] = 1;
                }
            }
        }
    }

    if (pointer.active) {
        const speed = Math.sqrt(pointer.vx * pointer.vx + pointer.vy * pointer.vy);
        state.emitAccumulator += speed * dt * FIELD.pointerEmitRate;
        let budget = 4;
        while (state.emitAccumulator >= 1 && budget-- > 0) {
            state.emitAccumulator -= 1;
            const angle = Math.atan2(-pointer.vy, -pointer.vx) + rand(-0.7, 0.7);
            const emitSpeed = rand(20, 90);
            particles.spawn(
                pointer.x,
                pointer.y,
                Math.cos(angle) * emitSpeed,
                Math.sin(angle) * emitSpeed,
                rand(0.35, 0.8),
                rand(0.7, 1.5),
                HEAT_STRESS,
            );
        }
    }

    state.ambientTimer += dt;
    if (state.ambientTimer >= FIELD.ambientInterval) {
        state.ambientTimer = 0;
        const node = nodes[(Math.random() * nodes.length) | 0];
        particles.spawn(
            node.x,
            node.y,
            rand(-6, 6),
            rand(-14, -4),
            rand(1, 2),
            rand(0.5, 1.1),
            HEAT_BASE,
        );
    }

    // Connective tissue: bonds form when nodes are close, resist stretching, and
    // snap with an elastic recoil when overstretched.
    links.count = 0;
    pulses.count = 0;
    const linkDistance = FIELD.linkDistance;
    const linkDistanceSq = linkDistance * linkDistance;
    const nodeCount = nodes.length;
    for (let i = 0; i < nodeCount; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodeCount; j++) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distSq = dx * dx + dy * dy;
            const index = i * nodeCount + j;
            let bond = bonds[index];
            const dist = Math.sqrt(distSq);

            if (dist < linkDistance) {
                if (snapped[index]) {
                    snapped[index] = 0;
                    bond = 0;
                }
                const target = 1 - dist / linkDistance;
                bond += (target - bond) * Math.min(1, FIELD.bondFormRate * dt);
                bonds[index] = bond;
                const stretch = dist / linkDistance;
                const taut = stretch < 0.55 ? 0 : (stretch - 0.55) / 0.45;
                if (taut > 0 && dist > 0.001) {
                    const tension = bond * taut * FIELD.bondPull;
                    a.ix -= (dx / dist) * tension * dt;
                    a.iy -= (dy / dist) * tension * dt;
                    b.ix += (dx / dist) * tension * dt;
                    b.iy += (dy / dist) * tension * dt;
                }
            } else if (bond > 0) {
                if (!snapped[index] && bond > FIELD.snapThreshold) {
                    snapped[index] = 1;
                    const ux = dist > 0.001 ? dx / dist : 1;
                    const uy = dist > 0.001 ? dy / dist : 0;
                    const recoil = FIELD.snapForce * bond;
                    const kickA = Math.min(recoil, FIELD.snapKickMax * a.speed);
                    const kickB = Math.min(recoil, FIELD.snapKickMax * b.speed);
                    a.ix += ux * kickA;
                    a.iy += uy * kickA;
                    b.ix -= ux * kickB;
                    b.iy -= uy * kickB;
                    a.stress = Math.max(a.stress, bond);
                    b.stress = Math.max(b.stress, bond);
                }
                bond *= Math.exp(-dt * FIELD.snapDecay);
                bonds[index] = bond;
            }

            if (bond <= 0.01 || distSq >= linkDistanceSq) continue;
            const near = 1 - dist / linkDistance;
            const heat = Math.min(1, Math.max(a.heat, b.heat));
            const alpha =
                Math.pow(bond, 0.8) *
                (0.42 + 0.58 * near) *
                FIELD.linkAlpha *
                (1 + 0.8 * heat);
            const threadWidth =
                FIELD.linkWidthMin + (FIELD.linkWidthMax - FIELD.linkWidthMin) * bond * near;
            links.push(i, j, Math.min(1, alpha), threadWidth, heat);

            if (alpha > 0.1) {
                const phase = (time * FIELD.pulseSpeed + hash(i, j)) % 1;
                const fade = Math.sin(phase * Math.PI);
                pulses.push(
                    a.x + (b.x - a.x) * phase,
                    a.y + (b.y - a.y) * phase,
                    alpha * FIELD.pulseAlpha * fade,
                    FIELD.pulseSize * (0.6 + near * 0.8),
                    heat,
                );
            }
        }
    }

    particles.update(dt, Math.exp(-FIELD.particleDrag * dt));
}
