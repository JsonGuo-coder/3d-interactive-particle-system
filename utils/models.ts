import * as THREE from 'three';
import { Shape } from '../types';

function getHeartPoints(count: number): Float32Array {
    const points = new Float32Array(count * 3);
    const scale = 0.5;
    for (let i = 0; i < count; i++) {
        const t = Math.random() * Math.PI * 2;
        const x = scale * 16 * Math.pow(Math.sin(t), 3);
        const y = scale * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const z = (Math.random() - 0.5) * 2;
        points[i * 3] = x;
        points[i * 3 + 1] = y;
        points[i * 3 + 2] = z;
    }
    return points;
}

function getFlowerPoints(count: number): Float32Array {
    const points = new Float32Array(count * 3);
    const scale = 8;
    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 2;
        const r = Math.sin(6 * theta) * Math.cos(3 * phi) * scale;
        const x = r * Math.cos(theta) * Math.sin(phi);
        const y = r * Math.sin(theta) * Math.sin(phi);
        const z = r * Math.cos(phi);
        points[i * 3] = x;
        points[i * 3 + 1] = y;
        points[i * 3 + 2] = z;
    }
    return points;
}

function getStarPoints(count: number): Float32Array {
    const points = new Float32Array(count * 3);
    const scale = 6;
    for (let i = 0; i < count; i++) {
        const phi = Math.random() * 2 * Math.PI;
        const costheta = Math.random() * 2 - 1;
        const theta = Math.acos(costheta);
        let r = scale * (1 + 0.5 * Math.sin(5 * theta) * Math.sin(5 * phi));
        if (Math.random() > 0.5) r *= Math.random();

        const x = r * Math.sin(theta) * Math.cos(phi);
        const y = r * Math.sin(theta) * Math.sin(phi);
        const z = r * Math.cos(theta);
        points[i * 3] = x;
        points[i * 3 + 1] = y;
        points[i * 3 + 2] = z;
    }
    return points;
}

function getBuddhaPoints(count: number): Float32Array {
    // Simplified point cloud of a sitting Buddha statue
    const buddhaModelPoints = [
      [0, -10.5, 0], [0, -9.5, 1], [0, -8.5, 1.5], [0, -7.5, 2], [0, -6.5, 2.2], [0, -5.5, 2.3], [0, -4.5, 2.2], [0, -3.5, 2],
      [-2, -9, 0], [2, -9, 0], [-3, -8, 1], [3, -8, 1], [-4, -6.5, 1.5], [4, -6.5, 1.5], [-5, -4, 1], [5, -4, 1], [-4, -2, 0.5], [4, -2, 0.5],
      [0, -2.5, 2.5], [0, -1.5, 3], [0, -0.5, 3.2], [0, 0.5, 3.3], [0, 1.5, 3.2], [0, 2.5, 3], [0, 3.5, 2.5],
      [-1, 1, 3.5], [1, 1, 3.5], [-2, 0.5, 3], [2, 0.5, 3], [-1.5, 2.5, 3], [1.5, 2.5, 3],
      [-2.5, 4, 1.5], [2.5, 4, 1.5], [0, 4.5, 2], [0, 5.5, 1.8], [0, 6.5, 1.5], [0, 7.5, 1], [0, 8.5, 0.5],
      [0, -9, -1], [-3, -7, -1], [3, -7, -1], [-5, -4, -0.5], [5, -4, -0.5]
    ];

    const points = new Float32Array(count * 3);
    const scale = 1.2;
    for (let i = 0; i < count; i++) {
        const p = buddhaModelPoints[Math.floor(Math.random() * buddhaModelPoints.length)];
        points[i * 3] = (p[0] + (Math.random() - 0.5) * 2) * scale;
        points[i * 3 + 1] = (p[1] + (Math.random() - 0.5) * 2) * scale;
        points[i * 3 + 2] = (p[2] + (Math.random() - 0.5) * 2) * scale;
    }
    return points;
}

export function getShapePoints(shape: Shape, count: number): Float32Array {
    switch (shape) {
        case Shape.Heart:
            return getHeartPoints(count);
        case Shape.Flower:
            return getFlowerPoints(count);
        case Shape.Star:
            return getStarPoints(count);
        case Shape.Buddha:
            return getBuddhaPoints(count);
        default:
            return new Float32Array(count * 3);
    }
}

class Firework {
    private points: THREE.Points;
    private velocities: THREE.Vector3[] = [];
    private lifespan: number;
    private readonly gravity = -0.01;

    constructor(scene: THREE.Scene, color: THREE.Color, position: THREE.Vector3) {
        const particleCount = 200 + Math.floor(Math.random() * 300);
        this.lifespan = 1.0;

        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = position.x;
            positions[i * 3 + 1] = position.y;
            positions[i * 3 + 2] = position.z;
            
            const v = new THREE.Vector3(
                (Math.random() - 0.5),
                (Math.random() - 0.5),
                (Math.random() - 0.5)
            );
            v.normalize().multiplyScalar(Math.random() * 0.5 + 0.1);
            this.velocities.push(v);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.15,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true,
        });
        
        this.points = new THREE.Points(geometry, material);
        scene.add(this.points);
    }

    update() {
        if (this.lifespan <= 0) return false;
        
        this.lifespan -= 0.015;
        (this.points.material as THREE.PointsMaterial).opacity = this.lifespan;
        
        const positions = (this.points.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
        
        for (let i = 0; i < this.velocities.length; i++) {
            this.velocities[i].y += this.gravity;
            positions[i * 3] += this.velocities[i].x;
            positions[i * 3 + 1] += this.velocities[i].y;
            positions[i * 3 + 2] += this.velocities[i].z;
        }
        
        this.points.geometry.attributes.position.needsUpdate = true;
        return true;
    }
    
    dispose() {
        this.points.geometry.dispose();
        (this.points.material as THREE.PointsMaterial).dispose();
        this.points.removeFromParent();
    }
}

export class FireworksSystem {
    private scene: THREE.Scene;
    private color: THREE.Color;
    private fireworks: Firework[] = [];
    private launchCooldown: number = 0;

    constructor(scene: THREE.Scene, color: string) {
        this.scene = scene;
        this.color = new THREE.Color(color);
    }

    update(clench: number) {
        if (clench > 0.9 && this.launchCooldown <= 0) {
            this.launch();
            this.launchCooldown = 20; // Cooldown for 20 frames
        }
        if (this.launchCooldown > 0) {
            this.launchCooldown--;
        }

        this.fireworks = this.fireworks.filter(f => {
            const alive = f.update();
            if (!alive) {
                f.dispose();
            }
            return alive;
        });
    }

    launch() {
        const position = new THREE.Vector3(
            (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 20
        );
        this.fireworks.push(new Firework(this.scene, this.color, position));
    }
    
    updateColor(color: string) {
        this.color.set(color);
    }

    dispose() {
        this.fireworks.forEach(f => f.dispose());
        this.fireworks = [];
    }
}