import Phaser from "phaser";
import { useRef, useEffect } from "react";
import type { Props } from "./catalog";
export default function Break({ finish }: Props) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    class Bricks extends Phaser.Scene {
      paddle!: Phaser.GameObjects.Rectangle;
      ball!: Phaser.GameObjects.Arc;
      body!: Phaser.Physics.Arcade.Body;
      keys?: Phaser.Types.Input.Keyboard.CursorKeys;
      points = 0;
      moving = false;
      create() {
        this.keys = this.input.keyboard?.createCursorKeys();
        this.physics.world.setBoundsCollision(true, true, true, false);
        this.paddle = this.add.rectangle(200, 438, 100, 14, 0x80fff6);
        this.physics.add.existing(this.paddle);
        (this.paddle.body as Phaser.Physics.Arcade.Body).setImmovable(true);
        this.ball = this.add.circle(200, 415, 8, 0xffdf4a);
        this.physics.add.existing(this.ball);
        this.body = this.ball.body as Phaser.Physics.Arcade.Body;
        this.body.setCircle(8).setBounce(1).setCollideWorldBounds(true);
        this.physics.add.collider(this.ball, this.paddle, () => {
          this.body.setVelocity((this.ball.x - this.paddle.x) * 5, -300);
        });
        for (let i = 0; i < 35; i++) {
          const block = this.add.rectangle(
            38 + (i % 7) * 54,
            65 + Math.floor(i / 7) * 26,
            49,
            21,
            [0xff5568, 0xff985b, 0xffd458, 0x71ebd5, 0x9976ff][
              Math.floor(i / 7)
            ],
          );
          this.physics.add.existing(block, true);
          this.physics.add.collider(this.ball, block, () => {
            block.destroy();
            this.points++;
            if (this.points === 35) finish(350, "Board cleared!");
          });
        }
        this.add
          .text(200, 20, "Tap to launch · drag to steer", { fontSize: "15px" })
          .setOrigin(0.5);
        this.input.on(
          "pointermove",
          (p: Phaser.Input.Pointer) =>
            (this.paddle.x = Phaser.Math.Clamp(p.x, 50, 350)),
        );
        this.input.on("pointerdown", () => this.launch());
      }
      launch() {
        if (!this.moving) {
          this.body.setVelocity(130, -300);
          this.moving = true;
        }
      }
      update() {
        if (this.keys?.left.isDown)
          this.paddle.x = Math.max(50, this.paddle.x - 6);
        if (this.keys?.right.isDown)
          this.paddle.x = Math.min(350, this.paddle.x + 6);
        if (this.keys?.space.isDown) this.launch();
        if (!this.moving) this.body.reset(this.paddle.x, 415);
        if (this.ball.y > 490) {
          this.scene.pause();
          finish(this.points * 10);
        }
      }
    }
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: 400,
      height: 480,
      backgroundColor: "#19183f",
      parent: host.current!,
      scene: Bricks,
      physics: { default: "arcade" },
      audio: { noAudio: true },
      banner: false,
    });
    return () => game.destroy(true);
  }, []);
  return <div className="bricks" ref={host} />;
}
