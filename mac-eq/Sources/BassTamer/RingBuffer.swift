import AudioToolbox
import os

/// Planar float ring buffer that carries audio from the capture engine (BlackHole)
/// to the playback engine (your speakers). The two devices run on separate clocks,
/// so the reader keeps a small cushion and resyncs if it drifts too far.
final class RingBuffer {
    private let channels: Int
    private let capacity: Int
    private let data: [UnsafeMutablePointer<Float>]
    private let lock: UnsafeMutablePointer<os_unfair_lock>
    private var writeIndex = 0
    private var readIndex = 0
    private var primed = false

    init(channels: Int, capacity: Int) {
        self.channels = channels
        self.capacity = capacity
        data = (0..<channels).map { _ in
            let p = UnsafeMutablePointer<Float>.allocate(capacity: capacity)
            p.initialize(repeating: 0, count: capacity)
            return p
        }
        lock = .allocate(capacity: 1)
        lock.initialize(to: os_unfair_lock())
    }

    deinit {
        data.forEach { $0.deallocate() }
        lock.deallocate()
    }

    func write(_ list: UnsafeMutableAudioBufferListPointer, frames: Int) {
        guard frames > 0, frames <= capacity, list.count > 0 else { return }
        os_unfair_lock_lock(lock)
        defer { os_unfair_lock_unlock(lock) }

        let start = writeIndex % capacity
        let first = min(frames, capacity - start)
        for ch in 0..<channels {
            // Mono sources get duplicated to both sides.
            guard let src = list[min(ch, list.count - 1)].mData?.assumingMemoryBound(to: Float.self) else { continue }
            (data[ch] + start).update(from: src, count: first)
            if frames > first { data[ch].update(from: src + first, count: frames - first) }
        }
        writeIndex += frames
        if writeIndex - readIndex > capacity { readIndex = writeIndex - capacity }
    }

    /// Fills `list` with `frames` frames, keeping roughly `target` frames of latency.
    func read(into list: UnsafeMutableAudioBufferListPointer, frames: Int, target: Int) {
        os_unfair_lock_lock(lock)
        defer { os_unfair_lock_unlock(lock) }

        let cushion = max(target, frames * 2)
        var available = writeIndex - readIndex

        if !primed {
            guard available >= cushion else { return silence(list, frames) }
            primed = true
        }
        if available > cushion * 4 {           // capture clock running ahead: skip forward
            readIndex = writeIndex - cushion
            available = cushion
        }
        if available < frames {                // underrun: go quiet and rebuild the cushion
            primed = false
            return silence(list, frames)
        }

        let start = readIndex % capacity
        let first = min(frames, capacity - start)
        for (ch, buf) in list.enumerated() {
            guard let dst = buf.mData?.assumingMemoryBound(to: Float.self) else { continue }
            let src = data[min(ch, channels - 1)]
            dst.update(from: src + start, count: first)
            if frames > first { (dst + first).update(from: src, count: frames - first) }
        }
        readIndex += frames
    }

    private func silence(_ list: UnsafeMutableAudioBufferListPointer, _ frames: Int) {
        for buf in list {
            guard let dst = buf.mData?.assumingMemoryBound(to: Float.self) else { continue }
            dst.initialize(repeating: 0, count: frames)
        }
    }
}
