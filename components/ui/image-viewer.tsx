"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const CLICK_SCALE = 2.5;
const SWIPE_DISTANCE = 60;

interface ImageViewerDialogProps {
    open: boolean;
    images: string[];
    index: number;
    alt?: string;
    onIndexChange: (index: number) => void;
    onClose: () => void;
}

interface Point {
    x: number;
    y: number;
}

interface View {
    scale: number;
    offset: Point;
}

const RESTING: View = { scale: MIN_SCALE, offset: { x: 0, y: 0 } };

const CONTROL_CLASS =
    "inline-flex size-11 items-center justify-center rounded-full relief-raised text-foreground transition-transform duration-150 hover:-translate-y-px active:translate-y-0 active:relief-inset disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const stop = (action: () => void) => (event: React.MouseEvent) => {
    event.stopPropagation();
    action();
};

export const ImageViewerDialog = ({
    open,
    images,
    index,
    alt,
    onIndexChange,
    onClose,
}: ImageViewerDialogProps) => {
    const count = images.length;
    const safeIndex = count > 0 ? ((index % count) + count) % count : 0;
    const src = images[safeIndex];

    // The dialog portal mounts a render late, so the stage is held in state
    const [frameEl, setFrameEl] = useState<HTMLDivElement | null>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const pointers = useRef(new Map<number, Point>());
    const drag = useRef<{ start: Point; origin: Point; moved: boolean } | null>(null);
    const pinch = useRef<{ distance: number; scale: number } | null>(null);

    const [view, setViewState] = useState<View>(RESTING);
    const viewRef = useRef<View>(RESTING);
    const [dragging, setDragging] = useState(false);
    const [direction, setDirection] = useState(1);

    const setView = (next: View) => {
        viewRef.current = next;
        setViewState(next);
    };

    const { scale, offset } = view;

    useEffect(() => {
        setView(RESTING);
    }, [safeIndex]);

    const clampOffset = (next: Point, atScale: number): Point => {
        const box = frameEl?.getBoundingClientRect();
        if (!box) return next;
        return {
            x: clamp(next.x, (-box.width * (atScale - 1)) / 2, (box.width * (atScale - 1)) / 2),
            y: clamp(next.y, (-box.height * (atScale - 1)) / 2, (box.height * (atScale - 1)) / 2),
        };
    };

    // Keeps the frame point under the cursor fixed while the scale changes
    const zoomAround = (nextScale: number, client: Point) => {
        const box = frameEl?.getBoundingClientRect();
        if (!box) return;
        const current = viewRef.current;
        const target = clamp(nextScale, MIN_SCALE, MAX_SCALE);
        if (target === current.scale) return;
        if (target === MIN_SCALE) {
            setView(RESTING);
            return;
        }
        const anchor = { x: client.x - box.left - box.width / 2, y: client.y - box.top - box.height / 2 };
        const ratio = target / current.scale;
        setView({
            scale: target,
            offset: clampOffset(
                {
                    x: anchor.x - (anchor.x - current.offset.x) * ratio,
                    y: anchor.y - (anchor.y - current.offset.y) * ratio,
                },
                target,
            ),
        });
    };

    // The letterbox around an object-contain image belongs to the backdrop
    const isOnImage = (x: number, y: number) => {
        const image = imageRef.current;
        const box = frameEl?.getBoundingClientRect();
        if (!image?.naturalWidth || !box) return true;
        const fit = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
        const current = viewRef.current;
        const halfW = (image.naturalWidth * fit * current.scale) / 2;
        const halfH = (image.naturalHeight * fit * current.scale) / 2;
        const centerX = box.left + box.width / 2 + current.offset.x;
        const centerY = box.top + box.height / 2 + current.offset.y;
        return Math.abs(x - centerX) <= halfW && Math.abs(y - centerY) <= halfH;
    };

    const goTo = (step: number) => {
        if (count < 2) return;
        setDirection(step);
        onIndexChange((safeIndex + step + count) % count);
    };

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pointers.current.size === 1) {
            drag.current = {
                start: { x: event.clientX, y: event.clientY },
                origin: { ...viewRef.current.offset },
                moved: false,
            };
        } else if (pointers.current.size === 2) {
            const [a, b] = Array.from(pointers.current.values());
            pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale: viewRef.current.scale };
            drag.current = null;
        }
        setDragging(true);
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!pointers.current.has(event.pointerId)) return;
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (pinch.current && pointers.current.size >= 2) {
            const [a, b] = Array.from(pointers.current.values());
            const distance = Math.hypot(a.x - b.x, a.y - b.y);
            const current = viewRef.current;
            const target = clamp(
                pinch.current.scale * (distance / pinch.current.distance),
                MIN_SCALE,
                MAX_SCALE,
            );
            if (target === MIN_SCALE) {
                setView(RESTING);
                return;
            }
            const ratio = target / current.scale;
            setView({
                scale: target,
                offset: clampOffset({ x: current.offset.x * ratio, y: current.offset.y * ratio }, target),
            });
            return;
        }

        const current = drag.current;
        if (!current) return;
        const dx = event.clientX - current.start.x;
        const dy = event.clientY - current.start.y;
        if (!current.moved && Math.hypot(dx, dy) > 4) current.moved = true;
        if (!current.moved) return;
        const { scale } = viewRef.current;
        if (scale > MIN_SCALE) {
            setView({ scale, offset: clampOffset({ x: current.origin.x + dx, y: current.origin.y + dy }, scale) });
        } else {
            setView({ scale, offset: { x: dx * 0.4, y: 0 } });
        }
    };

    const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!pointers.current.has(event.pointerId)) return;
        pointers.current.delete(event.pointerId);
        pinch.current = null;
        const current = drag.current;
        drag.current = null;
        setDragging(false);

        if (!current) {
            if (pointers.current.size === 0 && viewRef.current.scale === MIN_SCALE) setView(RESTING);
            return;
        }

        const dx = event.clientX - current.start.x;
        const dy = event.clientY - current.start.y;
        const { scale } = viewRef.current;

        if (scale > MIN_SCALE) {
            if (!current.moved) {
                if (isOnImage(event.clientX, event.clientY)) setView(RESTING);
                else onClose();
            }
            return;
        }

        if (current.moved && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) {
            goTo(dx < 0 ? 1 : -1);
            return;
        }

        setView(RESTING);
        if (!current.moved) {
            if (isOnImage(event.clientX, event.clientY)) {
                zoomAround(CLICK_SCALE, { x: event.clientX, y: event.clientY });
            } else {
                onClose();
            }
        }
    };

    const frameCenter = (): Point => {
        const box = frameEl?.getBoundingClientRect();
        return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: 0, y: 0 };
    };

    // The listeners subscribe once per open and read live handlers through a ref
    const actions = useRef({ goTo, zoomAround, setView, frameCenter });
    useEffect(() => {
        actions.current = { goTo, zoomAround, setView, frameCenter };
    });

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            const { goTo, zoomAround, setView, frameCenter } = actions.current;
            switch (event.key) {
                case "ArrowRight":
                    goTo(1);
                    break;
                case "ArrowLeft":
                    goTo(-1);
                    break;
                case "+":
                case "=":
                    zoomAround(viewRef.current.scale + 0.5, frameCenter());
                    break;
                case "-":
                    zoomAround(viewRef.current.scale - 0.5, frameCenter());
                    break;
                case "0":
                    setView(RESTING);
                    break;
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    useEffect(() => {
        const frame = frameEl;
        if (!open || !frame) return;
        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
            actions.current.zoomAround(viewRef.current.scale * factor, {
                x: event.clientX,
                y: event.clientY,
            });
        };
        frame.addEventListener("wheel", onWheel, { passive: false });
        return () => frame.removeEventListener("wheel", onWheel);
    }, [open, frameEl]);

    if (!open || !src) return null;

    const isZoomed = scale > MIN_SCALE;
    const transition = dragging ? "none" : "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)";

    return (
        <Dialog open onOpenChange={(next) => !next && onClose()}>
            <DialogContent
                showCloseButton={false}
                onClick={onClose}
                className="z-[99999] flex h-screen w-screen max-w-none max-h-none items-center justify-center gap-0 border-none bg-transparent p-0 shadow-none sm:rounded-none"
            >
                <DialogTitle className="sr-only">Image viewer</DialogTitle>

                {/* Stage: a tap on the image zooms, a tap on the letterbox closes, a swipe changes slide */}
                <div
                    ref={setFrameEl}
                    className={cn(
                        "relative h-[85vh] w-[90vw] max-w-[1400px] touch-none select-none",
                        isZoomed ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in",
                    )}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onClick={(event) => event.stopPropagation()}
                >
                    <AnimatePresence initial={false} custom={direction}>
                        <motion.div
                            key={src}
                            custom={direction}
                            initial={{ opacity: 0, x: direction * 48 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: direction * -48 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute inset-0"
                        >
                            <div
                                className="absolute inset-0"
                                style={{
                                    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                                    transition,
                                }}
                            >
                                <Image
                                    ref={imageRef}
                                    src={src}
                                    alt={`${alt ?? "Image"} ${safeIndex + 1} of ${count}`}
                                    fill
                                    sizes="(max-width: 1280px) 90vw, 1280px"
                                    className="pointer-events-none object-contain"
                                    draggable={false}
                                    quality={90}
                                    priority
                                />
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Controls never close the viewer */}
                <button
                    type="button"
                    aria-label="Close image viewer"
                    onClick={stop(onClose)}
                    className={cn(CONTROL_CLASS, "absolute right-4 top-4 z-30 sm:right-6 sm:top-6")}
                >
                    <X className="size-5" />
                </button>
                {count > 1 && (
                    <>
                        <div className="absolute left-3 top-1/2 z-30 -translate-y-1/2 sm:left-6">
                            <button
                                type="button"
                                aria-label="Previous image"
                                onClick={stop(() => goTo(-1))}
                                className={CONTROL_CLASS}
                            >
                                <ChevronLeft className="size-5" />
                            </button>
                        </div>
                        <div className="absolute right-3 top-1/2 z-30 -translate-y-1/2 sm:right-6">
                            <button
                                type="button"
                                aria-label="Next image"
                                onClick={stop(() => goTo(1))}
                                className={CONTROL_CLASS}
                            >
                                <ChevronRight className="size-5" />
                            </button>
                        </div>
                    </>
                )}
                <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3">
                    <button
                        type="button"
                        aria-label="Zoom out"
                        disabled={!isZoomed}
                        onClick={stop(() => zoomAround(scale - 0.5, frameCenter()))}
                        className={CONTROL_CLASS}
                    >
                        <ZoomOut className="size-5" />
                    </button>
                    <span className="rounded-full relief-flat px-4 py-1.5 text-xs font-medium tabular-nums text-foreground">
                        {safeIndex + 1} / {count}
                    </span>
                    <button
                        type="button"
                        aria-label="Zoom in"
                        disabled={scale >= MAX_SCALE}
                        onClick={stop(() => zoomAround(scale + 0.5, frameCenter()))}
                        className={CONTROL_CLASS}
                    >
                        <ZoomIn className="size-5" />
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
