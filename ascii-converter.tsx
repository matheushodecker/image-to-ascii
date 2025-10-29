"use client"

import type React from "react"

import { useState, useEffect, useRef, type ChangeEvent } from "react"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  GripVertical,
  Upload,
  Download,
  ImageIcon,
  X,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Camera,
  History,
  Palette,
  Settings,
  Zap,
} from "lucide-react"

// Define a type for colored ASCII characters
type ColoredChar = {
  char: string
  color: string
}

type ConversionHistory = {
  id: string
  timestamp: number
  settings: {
    resolution: number
    charSet: string
    inverted: boolean
    grayscale: boolean
    brightness: number
    contrast: number
    saturation: number
    algorithm: string
    rotation: number
    flipH: boolean
    flipV: boolean
    blur: number
    sharpen: number
  }
  preview: string
}

type StylePreset = {
  name: string
  settings: Partial<ConversionHistory["settings"]>
}

export default function AsciiConverter() {
  // Add this at the beginning of the component, right after the imports
  useEffect(() => {
    // Set document background to black
    if (typeof document !== "undefined") {
      document.documentElement.style.backgroundColor = "black"
      document.body.style.backgroundColor = "black"
    }

    return () => {
      // Clean up when component unmounts
      if (typeof document !== "undefined") {
        document.documentElement.style.backgroundColor = ""
        document.body.style.backgroundColor = ""
      }
    }
  }, [])

  const [resolution, setResolution] = useState(0.11)
  const [resolutionPreset, setResolutionPreset] = useState("medium")
  const [inverted, setInverted] = useState(false)
  const [grayscale, setGrayscale] = useState(true)
  const [charSet, setCharSet] = useState("standard")
  const [loading, setLoading] = useState(true)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [asciiArt, setAsciiArt] = useState<string>("")
  const [coloredAsciiArt, setColoredAsciiArt] = useState<ColoredChar[][]>([])
  const [leftPanelWidth, setLeftPanelWidth] = useState(25) // percentage
  const [isDragging, setIsDragging] = useState(false)
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDesktop, setIsDesktop] = useState(false)
  const [isHydrated, setIsHydrated] = useState(false)
  const [sidebarNarrow, setSidebarNarrow] = useState(false)
  const [hasCustomImage, setHasCustomImage] = useState(false)
  const [customImageName, setCustomImageName] = useState("")

  const [brightness, setBrightness] = useState(1.0)
  const [contrast, setContrast] = useState(1.0)
  const [saturation, setSaturation] = useState(1.0)
  const [algorithm, setAlgorithm] = useState("luminance")
  const [rotation, setRotation] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [blur, setBlur] = useState(0)
  const [sharpen, setSharpen] = useState(0)
  const [showOriginal, setShowOriginal] = useState(false)
  const [animateTyping, setAnimateTyping] = useState(false)
  const [typingSpeed, setTypingSpeed] = useState(50)
  const [history, setHistory] = useState<ConversionHistory[]>([])
  const [currentPreset, setCurrentPreset] = useState("custom")

  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  // Add a new ref for the output canvas
  const outputCanvasRef = useRef<HTMLCanvasElement>(null)
  const processedCanvasRef = useRef<HTMLCanvasElement>(null)

  const charSets = {
    standard: " .:-=+*#%@",
    detailed: " .,:;i1tfLCG08@",
    blocks: " ░▒▓█",
    minimal: " .:█",
    extended: " .`'^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    numbers: " 123456789",
    letters: " abcdefghijklmnopqrstuvwxyz",
    symbols: " .,-~:;=!*#$@",
    braille: " ⠁⠃⠇⠏⠟⠿⡿⣿",
    geometric: " ▁▂▃▄▅▆▇█",
    dots: " ·•●",
  }

  const resolutionPresets = {
    low: { value: 0.05, label: "Baixa (Texto pequeno)" },
    medium: { value: 0.11, label: "Média (Balanceada)" },
    high: { value: 0.2, label: "Alta (Mais detalhes)" },
    ultra: { value: 0.35, label: "Ultra (Máximo detalhe)" },
    custom: { value: resolution, label: "Personalizada" },
  }

  const stylePresets: Record<string, StylePreset> = {
    custom: { name: "Personalizado", settings: {} },
    classic: {
      name: "Clássico",
      settings: {
        charSet: "standard",
        grayscale: true,
        brightness: 1.0,
        contrast: 1.0,
        algorithm: "luminance",
      },
    },
    artistic: {
      name: "Artístico",
      settings: {
        charSet: "detailed",
        grayscale: false,
        brightness: 1.2,
        contrast: 1.3,
        saturation: 1.4,
        algorithm: "contrast",
      },
    },
    minimal: {
      name: "Minimalista",
      settings: {
        charSet: "minimal",
        grayscale: true,
        brightness: 0.9,
        contrast: 1.5,
        algorithm: "luminance",
      },
    },
    cyberpunk: {
      name: "Cyberpunk",
      settings: {
        charSet: "symbols",
        grayscale: false,
        brightness: 1.1,
        contrast: 1.4,
        saturation: 0.8,
        inverted: true,
        algorithm: "edge",
      },
    },
    retro: {
      name: "Retrô",
      settings: {
        charSet: "blocks",
        grayscale: true,
        brightness: 0.8,
        contrast: 1.2,
        algorithm: "luminance",
      },
    },
  }

  // Set hydration state
  useEffect(() => {
    setIsHydrated(true)
  }, [])

  useEffect(() => {
    if (!isHydrated) return

    // Check if we're on the client side
    setIsDesktop(window.innerWidth >= 768)

    // Add resize listener
    const handleResize = () => {
      const newIsDesktop = window.innerWidth >= 768
      setIsDesktop(newIsDesktop)

      // Reset panel width if switching between mobile and desktop
      if (newIsDesktop !== isDesktop) {
        setLeftPanelWidth(25) // Reset to default when switching layouts
      }
    }

    window.addEventListener("resize", handleResize)

    // Load default image
    loadDefaultImage()

    return () => {
      window.removeEventListener("resize", handleResize)
    }
  }, [isDesktop, isHydrated])

  // Check if sidebar is narrow
  useEffect(() => {
    if (!isHydrated || !isDesktop) return

    // Check if sidebar is narrow (less than 200px)
    const checkSidebarWidth = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth
        const sidebarWidth = (leftPanelWidth / 100) * containerWidth
        setSidebarNarrow(sidebarWidth < 350)
      }
    }

    checkSidebarWidth()

    // Add resize listener to check sidebar width
    window.addEventListener("resize", checkSidebarWidth)

    return () => {
      window.removeEventListener("resize", checkSidebarWidth)
    }
  }, [leftPanelWidth, isHydrated, isDesktop])

  useEffect(() => {
    if (imageLoaded && imageRef.current) {
      convertToAscii()
    }
  }, [
    resolution,
    inverted,
    grayscale,
    charSet,
    imageLoaded,
    brightness,
    contrast,
    saturation,
    algorithm,
    rotation,
    flipH,
    flipV,
    blur,
    sharpen,
  ])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && containerRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect()
        const newLeftWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100

        // Limit the minimum width of each panel to 20%
        if (newLeftWidth >= 20 && newLeftWidth <= 80) {
          setLeftPanelWidth(newLeftWidth)
        }
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }
  }, [isDragging])

  const startDragging = () => {
    setIsDragging(true)
  }

  const loadDefaultImage = () => {
    setLoading(true)
    setError(null)
    setImageLoaded(false)
    setHasCustomImage(false)
    setCustomImageName("")

    // Create a new image element
    const img = new Image()
    img.crossOrigin = "anonymous"

    img.onload = () => {
      if (img.width === 0 || img.height === 0) {
        setError("Invalid image dimensions")
        setLoading(false)
        return
      }

      imageRef.current = img
      setImageLoaded(true)
      setLoading(false)
    }

    img.onerror = () => {
      setError("Failed to load image")
      setLoading(false)
    }

    // Set the source after setting up event handlers
    img.src="/images/design-mode/CleanShot%202025-04-21%20at%2007.18.50%402x.png"
  }

  const loadImage = (src: string) => {
    setLoading(true)
    setError(null)
    setImageLoaded(false)

    // Create a new image element
    const img = new Image()
    img.crossOrigin = "anonymous"

    img.onload = () => {
      if (img.width === 0 || img.height === 0) {
        setError("Invalid image dimensions")
        setLoading(false)
        return
      }

      imageRef.current = img
      setImageLoaded(true)
      setLoading(false)
    }

    img.onerror = () => {
      setError("Failed to load image")
      setLoading(false)
    }

    // Set the source after setting up event handlers
    img.src = src
  }

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file")
      return
    }

    setHasCustomImage(true)
    setCustomImageName(file.name)

    const reader = new FileReader()
    reader.onload = (e) => {
      if (e.target?.result) {
        loadImage(e.target.result as string)
      }
    }
    reader.onerror = () => {
      setError("Failed to read file")
    }
    reader.readAsDataURL(file)
  }

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingFile(true)
  }

  const handleDragLeave = () => {
    setIsDraggingFile(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingFile(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0])
    }
  }

  const handleResolutionPresetChange = (preset: string) => {
    setResolutionPreset(preset)
    if (preset !== "custom") {
      setResolution(resolutionPresets[preset as keyof typeof resolutionPresets].value)
    }
  }

  const handleResolutionChange = (value: number[]) => {
    setResolution(value[0])
    setResolutionPreset("custom")
  }

  const resetToDefaultImage = () => {
    loadDefaultImage()
  }

  const applyStylePreset = (presetKey: string) => {
    setCurrentPreset(presetKey)
    if (presetKey === "custom") return

    const preset = stylePresets[presetKey]
    if (preset.settings.charSet) setCharSet(preset.settings.charSet)
    if (preset.settings.grayscale !== undefined) setGrayscale(preset.settings.grayscale)
    if (preset.settings.brightness !== undefined) setBrightness(preset.settings.brightness)
    if (preset.settings.contrast !== undefined) setContrast(preset.settings.contrast)
    if (preset.settings.saturation !== undefined) setSaturation(preset.settings.saturation)
    if (preset.settings.algorithm) setAlgorithm(preset.settings.algorithm)
    if (preset.settings.inverted !== undefined) setInverted(preset.settings.inverted)
  }

  const saveToHistory = () => {
    const newEntry: ConversionHistory = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      settings: {
        resolution,
        charSet,
        inverted,
        grayscale,
        brightness,
        contrast,
        saturation,
        algorithm,
        rotation,
        flipH,
        flipV,
        blur,
        sharpen,
      },
      preview: asciiArt.split("\n").slice(0, 3).join("\n") + "...",
    }

    setHistory((prev) => [newEntry, ...prev.slice(0, 9)]) // Keep only last 10
  }

  const loadFromHistory = (entry: ConversionHistory) => {
    const s = entry.settings
    setResolution(s.resolution)
    setCharSet(s.charSet)
    setInverted(s.inverted)
    setGrayscale(s.grayscale)
    setBrightness(s.brightness)
    setContrast(s.contrast)
    setSaturation(s.saturation)
    setAlgorithm(s.algorithm)
    setRotation(s.rotation)
    setFlipH(s.flipH)
    setFlipV(s.flipV)
    setBlur(s.blur)
    setSharpen(s.sharpen)
    setCurrentPreset("custom")
  }

  // Helper function to adjust color brightness
  const adjustColorBrightness = (r: number, g: number, b: number, factor: number): string => {
    // Ensure the colors are visible against black background
    const minBrightness = 40 // Minimum brightness to ensure visibility
    r = Math.max(Math.min(Math.round(r * factor), 255), minBrightness)
    g = Math.max(Math.min(Math.round(g * factor), 255), minBrightness)
    b = Math.max(Math.min(Math.round(b * factor), 255), minBrightness)
    return `rgb(${r}, ${g}, ${b})`
  }

  const applyImageFilters = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data

    // Apply brightness, contrast, and saturation
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i]
      let g = data[i + 1]
      let b = data[i + 2]

      // Brightness
      r = Math.min(255, Math.max(0, r * brightness))
      g = Math.min(255, Math.max(0, g * brightness))
      b = Math.min(255, Math.max(0, b * brightness))

      // Contrast
      r = Math.min(255, Math.max(0, ((r / 255 - 0.5) * contrast + 0.5) * 255))
      g = Math.min(255, Math.max(0, ((g / 255 - 0.5) * contrast + 0.5) * 255))
      b = Math.min(255, Math.max(0, ((b / 255 - 0.5) * contrast + 0.5) * 255))

      // Saturation
      const gray = 0.299 * r + 0.587 * g + 0.114 * b
      r = Math.min(255, Math.max(0, gray + saturation * (r - gray)))
      g = Math.min(255, Math.max(0, gray + saturation * (g - gray)))
      b = Math.min(255, Math.max(0, gray + saturation * (b - gray)))

      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
    }

    ctx.putImageData(imageData, 0, 0)

    // Apply blur if needed
    if (blur > 0) {
      ctx.filter = `blur(${blur}px)`
      ctx.drawImage(canvas, 0, 0)
      ctx.filter = "none"
    }
  }

  // Add this function after the adjustColorBrightness function
  const renderToCanvas = () => {
    if (!outputCanvasRef.current || !asciiArt || coloredAsciiArt.length === 0) return

    const canvas = outputCanvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Clear the canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Set font properties to match the DOM rendering
    const fontSize = 8 // Base font size in pixels
    ctx.font = `${fontSize}px monospace`
    ctx.textBaseline = "top"

    // Calculate dimensions
    const lineHeight = fontSize
    const charWidth = fontSize * 0.6 // Approximate width of monospace character

    // Resize canvas to fit the ASCII art
    if (grayscale) {
      const lines = asciiArt.split("\n")
      const maxLineLength = Math.max(...lines.map((line) => line.length))
      canvas.width = maxLineLength * charWidth
      canvas.height = lines.length * lineHeight
    } else {
      canvas.width = coloredAsciiArt[0].length * charWidth
      canvas.height = coloredAsciiArt.length * lineHeight
    }

    // Re-apply font after canvas resize
    ctx.font = `${fontSize}px monospace`
    ctx.textBaseline = "top"

    // Render the ASCII art
    if (grayscale) {
      ctx.fillStyle = "white"
      asciiArt.split("\n").forEach((line, lineIndex) => {
        ctx.fillText(line, 0, lineIndex * lineHeight)
      })
    } else {
      coloredAsciiArt.forEach((row, rowIndex) => {
        row.forEach((col, colIndex) => {
          ctx.fillStyle = col.color
          ctx.fillText(col.char, colIndex * charWidth, rowIndex * lineHeight)
        })
      })
    }
  }

  // Add this effect to trigger canvas rendering when ASCII art changes
  useEffect(() => {
    if (imageLoaded && !loading && !error) {
      renderToCanvas()
    }
  }, [asciiArt, coloredAsciiArt, grayscale, loading, error, imageLoaded])

  const convertToAscii = () => {
    try {
      if (!canvasRef.current || !imageRef.current) {
        throw new Error("Canvas or image not available")
      }

      const img = imageRef.current

      // Validate image dimensions
      if (img.width === 0 || img.height === 0) {
        throw new Error("Invalid image dimensions")
      }

      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        throw new Error("Could not get canvas context")
      }

      // Set canvas dimensions to match the image
      canvas.width = img.width
      canvas.height = img.height

      // Clear the canvas first
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Save context for transformations
      ctx.save()

      // Apply transformations
      const centerX = canvas.width / 2
      const centerY = canvas.height / 2

      ctx.translate(centerX, centerY)

      // Apply rotation
      if (rotation !== 0) {
        ctx.rotate((rotation * Math.PI) / 180)
      }

      // Apply flipping
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1)

      // Draw image to canvas
      ctx.drawImage(img, -img.width / 2, -img.height / 2, img.width, img.height)

      // Restore context
      ctx.restore()

      // Apply image filters
      applyImageFilters(canvas, ctx)

      // Get image data - this is where the error was occurring
      let imageData
      try {
        imageData = ctx.getImageData(0, 0, img.width, img.height)
      } catch (e) {
        throw new Error("Failed to get image data. This might be a CORS issue.")
      }

      const data = imageData.data

      // Choose character set
      const chars = charSets[charSet as keyof typeof charSets]

      // Calculate dimensions based on resolution
      const width = Math.floor(img.width * resolution)
      const height = Math.floor(img.height * resolution)

      // Calculate aspect ratio correction for monospace font
      const fontAspect = 0.5 // Width/height ratio of monospace font characters
      const widthStep = Math.ceil(img.width / width)
      const heightStep = Math.ceil(img.height / height / fontAspect)

      let result = ""
      const coloredResult: ColoredChar[][] = []

      // Process the image
      for (let y = 0; y < img.height; y += heightStep) {
        const coloredRow: ColoredChar[] = []

        for (let x = 0; x < img.width; x += widthStep) {
          const pos = (y * img.width + x) * 4

          const r = data[pos]
          const g = data[pos + 1]
          const b = data[pos + 2]

          // Calculate brightness based on algorithm
          let brightness
          switch (algorithm) {
            case "luminance":
              brightness = (r * 0.299 + g * 0.587 + b * 0.114) / 255
              break
            case "contrast":
              const avg = (r + g + b) / 3
              const maxChannel = Math.max(r, g, b)
              const minChannel = Math.min(r, g, b)
              brightness = (maxChannel - minChannel) / 255
              break
            case "edge":
              // Simple edge detection using neighboring pixels
              const nextPos = Math.min(pos + 4, data.length - 4)
              const belowPos = Math.min(pos + img.width * 4, data.length - 4)
              const edgeX = Math.abs(data[pos] - data[nextPos])
              const edgeY = Math.abs(data[pos] - data[belowPos])
              brightness = Math.min((edgeX + edgeY) / 255, 1)
              break
            default:
              brightness = (r * 0.299 + g * 0.587 + b * 0.114) / 255
          }

          // Invert if needed
          if (inverted) brightness = 1 - brightness

          // Map brightness to character
          const charIndex = Math.floor(brightness * (chars.length - 1))
          const char = chars[charIndex]

          result += char

          // For colored mode, store the character and its color
          if (!grayscale) {
            // Adjust color brightness based on the character density
            // Characters with more "ink" (later in the charset) should be brighter
            const brightnessFactor = (charIndex / (chars.length - 1)) * 1.5 + 0.5
            const color = adjustColorBrightness(r, g, b, brightnessFactor)
            coloredRow.push({ char, color })
          } else {
            // For grayscale mode, we still need to populate the array
            coloredRow.push({ char, color: "white" })
          }
        }

        result += "\n"
        coloredResult.push(coloredRow)
      }

      setAsciiArt(result)
      setColoredAsciiArt(coloredResult)
      setError(null)
    } catch (err) {
      console.error("Error converting to ASCII:", err)
      setError(err instanceof Error ? err.message : "Unknown error occurred")
      setAsciiArt("")
      setColoredAsciiArt([])
    }
  }

  const downloadAsciiArt = () => {
    if (!asciiArt) {
      setError("No ASCII art to download")
      return
    }

    const element = document.createElement("a")
    const file = new Blob([asciiArt], { type: "text/plain" })
    element.href = URL.createObjectURL(file)
    element.download = "ascii-art.txt"
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  const downloadAsciiAsImage = () => {
    if (!outputCanvasRef.current) {
      setError("No ASCII art to download")
      return
    }

    const canvas = outputCanvasRef.current
    const link = document.createElement("a")
    link.download = "ascii-art.png"
    link.href = canvas.toDataURL()
    link.click()
  }

  return (
    <div className="min-h-screen w-full bg-black text-white">
      <div
        ref={containerRef}
        className="flex flex-col md:flex-row min-h-screen w-full overflow-hidden select-none"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* ASCII Art Preview - Top on mobile, Right on desktop */}
        <div
          ref={previewRef}
          className={`order-1 md:order-2 flex-1 bg-black overflow-auto flex items-center justify-center ${
            isDraggingFile ? "bg-opacity-50" : ""
          } relative`}
          style={{
            ...(isHydrated && isDesktop
              ? {
                  width: `${100 - leftPanelWidth}%`,
                  marginLeft: `${leftPanelWidth}%`,
                }
              : {}),
          }}
        >
          {isDraggingFile && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-80 z-10 select-none border-2 border-dashed border-stone-400">
              <div className="text-center">
                <ImageIcon className="h-16 w-16 text-stone-400 mx-auto mb-4" />
                <div className="text-white text-xl font-mono mb-2">Solte sua imagem aqui</div>
                <div className="text-stone-400 text-sm font-mono">Formatos suportados: JPG, PNG, GIF, WebP</div>
              </div>
            </div>
          )}

          <div className={`flex ${showOriginal ? "gap-4" : ""} items-center justify-center w-full h-full p-4`}>
            {showOriginal && imageRef.current && (
              <div className="flex-1 flex items-center justify-center">
                <img
                  src={imageRef.current.src || "/placeholder.svg"}
                  alt="Original"
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            )}

            <div className="flex-1 flex items-center justify-center">
              {loading ? (
                <div className="text-white font-mono select-none">Loading image...</div>
              ) : error ? (
                <div className="text-red-400 font-mono p-4 text-center select-none">
                  {error}
                  <div className="mt-2 text-white text-sm">Try uploading a different image or refreshing the page.</div>
                </div>
              ) : (
                <canvas
                  ref={outputCanvasRef}
                  className="max-w-full select-text"
                  style={{
                    fontSize: "0.4rem",
                    lineHeight: "0.4rem",
                    fontFamily: "monospace",
                  }}
                />
              )}
            </div>
          </div>

        
        </div>

        {/* Resizable divider - Only visible on desktop after hydration */}
        {isHydrated && isDesktop && (
          <div
            className="order-3 w-2 bg-stone-800 hover:bg-stone-700 cursor-col-resize items-center justify-center z-10 transition-opacity duration-300"
            onMouseDown={startDragging}
            style={{
              position: "absolute",
              left: `${leftPanelWidth}%`,
              top: 0,
              bottom: 0,
              display: "flex",
            }}
          >
            <GripVertical className="h-6 w-6 text-stone-500" />
          </div>
        )}

        {/* Control Panel - Bottom on mobile, Left on desktop */}
        <div
          className={`order-2 md:order-1 w-full md:h-auto p-2 md:p-4 bg-stone-900 font-mono text-stone-300 transition-opacity duration-300 ${
            !isHydrated ? "opacity-0" : "opacity-100"
          }`}
          style={{
            width: "100%",
            height: "auto",
            flex: "0 0 auto",
            ...(isHydrated && isDesktop
              ? {
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${leftPanelWidth}%`,
                  overflowY: "auto",
                }
              : {}),
          }}
        >
          <div className="space-y-4 p-2 md:p-4 border border-stone-700 rounded-md">
            <div className="space-y-1">
              <h1 className="text-lg text-stone-100 font-bold">CONVERSOR DE ARTE ASCII</h1>
              {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
            </div>

            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-4 bg-stone-800">
                <TabsTrigger value="basic" className="text-xs data-[state=active]:bg-stone-700">
                  <Settings className="h-3 w-3 mr-1" />
                  {sidebarNarrow ? "" : "Básico"}
                </TabsTrigger>
                <TabsTrigger value="effects" className="text-xs data-[state=active]:bg-stone-700">
                  <Zap className="h-3 w-3 mr-1" />
                  {sidebarNarrow ? "" : "Efeitos"}
                </TabsTrigger>
                <TabsTrigger value="style" className="text-xs data-[state=active]:bg-stone-700">
                  <Palette className="h-3 w-3 mr-1" />
                  {sidebarNarrow ? "" : "Estilo"}
                </TabsTrigger>
                <TabsTrigger value="history" className="text-xs data-[state=active]:bg-stone-700">
                  <History className="h-3 w-3 mr-1" />
                  {sidebarNarrow ? "" : "Histórico"}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="space-y-3 border-t border-stone-700 pt-4">
                  <Label className="text-stone-300 font-semibold">Imagem</Label>

                  {hasCustomImage && (
                    <div className="flex items-center justify-between bg-stone-800 p-2 rounded border border-stone-600">
                      <div className="flex items-center space-x-2">
                        <ImageIcon className="h-4 w-4 text-stone-400" />
                        <span className="text-stone-300 text-sm truncate">{customImageName}</span>
                      </div>
                      <Button
                        onClick={resetToDefaultImage}
                        size="sm"
                        variant="ghost"
                        className="text-stone-400 hover:text-stone-200 p-1"
                        title="Voltar à imagem padrão"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 bg-stone-700 hover:bg-stone-600 text-stone-200 border-stone-600"
                      disabled={loading}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      {sidebarNarrow ? "Upload" : "Enviar Foto"}
                    </Button>
                  </div>

                  <div className="text-xs text-stone-500 text-center">Ou arraste e solte uma imagem na tela</div>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="space-y-3 border-t border-stone-700 pt-4">
                    <Label className="text-stone-300 font-semibold">Resolução</Label>

                    <div className="space-y-2">
                      <Select value={resolutionPreset} onValueChange={handleResolutionPresetChange}>
                        <SelectTrigger className="bg-stone-800 border-stone-700 text-stone-300">
                          <SelectValue placeholder="Selecione a resolução" />
                        </SelectTrigger>
                        <SelectContent className="bg-stone-800 border-stone-700 text-stone-300">
                          {Object.entries(resolutionPresets).map(([key, preset]) => (
                            <SelectItem key={key} value={key} className="focus:bg-stone-700 focus:text-stone-100">
                              {preset.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {resolutionPreset === "custom" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="resolution" className="text-stone-400 text-sm">
                            Personalizada: {resolution.toFixed(3)}
                          </Label>
                        </div>
                        <Slider
                          id="resolution"
                          min={0.02}
                          max={0.5}
                          step={0.005}
                          value={[resolution]}
                          onValueChange={handleResolutionChange}
                          className="[&>span]:border-none [&_.bg-primary]:bg-stone-800 [&>.bg-background]:bg-stone-500/30"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-stone-700 pt-4">
                    <Label htmlFor="charset" className="text-stone-300 font-semibold">
                      Conjunto de Caracteres
                    </Label>
                    <Select value={charSet} onValueChange={setCharSet}>
                      <SelectTrigger id="charset" className="bg-stone-800 border-stone-700 text-stone-300">
                        <SelectValue placeholder="Select character set" />
                      </SelectTrigger>
                      <SelectContent className="bg-stone-800 border-stone-700 text-stone-300">
                        <SelectItem value="standard" className="focus:bg-stone-700 focus:text-stone-100">
                          Padrão
                        </SelectItem>
                        <SelectItem value="detailed" className="focus:bg-stone-700 focus:text-stone-100">
                          Detalhado
                        </SelectItem>
                        <SelectItem value="blocks" className="focus:bg-stone-700 focus:text-stone-100">
                          Blocos
                        </SelectItem>
                        <SelectItem value="minimal" className="focus:bg-stone-700 focus:text-stone-100">
                          Minimalista
                        </SelectItem>
                        <SelectItem value="extended" className="focus:bg-stone-700 focus:text-stone-100">
                          Extendido
                        </SelectItem>
                        <SelectItem value="numbers" className="focus:bg-stone-700 focus:text-stone-100">
                          Números
                        </SelectItem>
                        <SelectItem value="letters" className="focus:bg-stone-700 focus:text-stone-100">
                          Letras
                        </SelectItem>
                        <SelectItem value="symbols" className="focus:bg-stone-700 focus:text-stone-100">
                          Símbolos
                        </SelectItem>
                        <SelectItem value="braille" className="focus:bg-stone-700 focus:text-stone-100">
                          Braille
                        </SelectItem>
                        <SelectItem value="geometric" className="focus:bg-stone-700 focus:text-stone-100">
                          Geométrico
                        </SelectItem>
                        <SelectItem value="dots" className="focus:bg-stone-700 focus:text-stone-100">
                          Pontos
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2 border-t border-stone-700 pt-4">
                    <Label htmlFor="algorithm" className="text-stone-300 font-semibold">
                      Algoritmo de Conversão
                    </Label>
                    <Select value={algorithm} onValueChange={setAlgorithm}>
                      <SelectTrigger id="algorithm" className="bg-stone-800 border-stone-700 text-stone-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-stone-800 border-stone-700 text-stone-300">
                        <SelectItem value="luminance" className="focus:bg-stone-700 focus:text-stone-100">
                          Luminância (Padrão)
                        </SelectItem>
                        <SelectItem value="contrast" className="focus:bg-stone-700 focus:text-stone-100">
                          Contraste
                        </SelectItem>
                        <SelectItem value="edge" className="focus:bg-stone-700 focus:text-stone-100">
                          Detecção de Bordas
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center space-x-2 border-t border-stone-700 pt-4">
                    <Switch
                      id="invert"
                      checked={inverted}
                      onCheckedChange={setInverted}
                      className="data-[state=checked]:bg-stone-600"
                    />
                    <Label htmlFor="invert" className="text-stone-300">
                      Inverter Cores
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2 border-t border-stone-700 pt-4">
                    <Switch
                      id="grayscale"
                      checked={grayscale}
                      onCheckedChange={setGrayscale}
                      className="data-[state=checked]:bg-stone-600"
                    />
                    <Label htmlFor="grayscale" className="text-stone-300">
                      Modo Escala de Cinza
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2 border-t border-stone-700 pt-4">
                    <Switch
                      id="showOriginal"
                      checked={showOriginal}
                      onCheckedChange={setShowOriginal}
                      className="data-[state=checked]:bg-stone-600"
                    />
                    <Label htmlFor="showOriginal" className="text-stone-300">
                      Comparar com Original
                    </Label>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="effects" className="space-y-4">
                <div className="space-y-4">
                  <Label className="text-stone-300 font-semibold">Ajustes de Imagem</Label>

                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label className="text-stone-400 text-sm">Brilho: {brightness.toFixed(2)}</Label>
                      <Slider
                        min={0.1}
                        max={2.0}
                        step={0.1}
                        value={[brightness]}
                        onValueChange={(value) => setBrightness(value[0])}
                        className="[&>span]:border-none [&_.bg-primary]:bg-stone-800 [&>.bg-background]:bg-stone-500/30"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-stone-400 text-sm">Contraste: {contrast.toFixed(2)}</Label>
                      <Slider
                        min={0.1}
                        max={3.0}
                        step={0.1}
                        value={[contrast]}
                        onValueChange={(value) => setContrast(value[0])}
                        className="[&>span]:border-none [&_.bg-primary]:bg-stone-800 [&>.bg-background]:bg-stone-500/30"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-stone-400 text-sm">Saturação: {saturation.toFixed(2)}</Label>
                      <Slider
                        min={0.0}
                        max={2.0}
                        step={0.1}
                        value={[saturation]}
                        onValueChange={(value) => setSaturation(value[0])}
                        className="[&>span]:border-none [&_.bg-primary]:bg-stone-800 [&>.bg-background]:bg-stone-500/30"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-stone-400 text-sm">Desfoque: {blur.toFixed(1)}px</Label>
                      <Slider
                        min={0}
                        max={10}
                        step={0.5}
                        value={[blur]}
                        onValueChange={(value) => setBlur(value[0])}
                        className="[&>span]:border-none [&_.bg-primary]:bg-stone-800 [&>.bg-background]:bg-stone-500/30"
                      />
                    </div>
                  </div>

                  <div className="space-y-4 border-t border-stone-700 pt-4">
                    <Label className="text-stone-300 font-semibold">Transformações</Label>

                    <div className="flex gap-2">
                      <Button
                        onClick={() => setRotation((prev) => (prev + 90) % 360)}
                        size="sm"
                        className="bg-stone-700 hover:bg-stone-600"
                        title="Rotacionar 90°"
                      >
                        <RotateCw className="h-4 w-4" />
                      </Button>
                      <Button
                        onClick={() => setFlipH(!flipH)}
                        size="sm"
                        className={`${flipH ? "bg-stone-600" : "bg-stone-700"} hover:bg-stone-600`}
                        title="Espelhar Horizontalmente"
                      >
                        <FlipHorizontal className="h-4 w-4" />
                      </Button>
                      <Button
                        onClick={() => setFlipV(!flipV)}
                        size="sm"
                        className={`${flipV ? "bg-stone-600" : "bg-stone-700"} hover:bg-stone-600`}
                        title="Espelhar Verticalmente"
                      >
                        <FlipVertical className="h-4 w-4" />
                      </Button>
                    </div>

                    {rotation !== 0 && <div className="text-xs text-stone-400">Rotação: {rotation}°</div>}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="style" className="space-y-4">
                <div className="space-y-4">
                  <Label className="text-stone-300 font-semibold">Presets de Estilo</Label>

                  <Select value={currentPreset} onValueChange={applyStylePreset}>
                    <SelectTrigger className="bg-stone-800 border-stone-700 text-stone-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-stone-800 border-stone-700 text-stone-300">
                      {Object.entries(stylePresets).map(([key, preset]) => (
                        <SelectItem key={key} value={key} className="focus:bg-stone-700 focus:text-stone-100">
                          {preset.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="space-y-2 border-t border-stone-700 pt-4">
                    <Button
                      onClick={saveToHistory}
                      className="w-full bg-stone-700 hover:bg-stone-600"
                      disabled={!asciiArt}
                    >
                      Salvar Configuração Atual
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="history" className="space-y-4">
                <div className="space-y-4">
                  <Label className="text-stone-300 font-semibold">Histórico de Conversões</Label>

                  {history.length === 0 ? (
                    <div className="text-stone-500 text-sm text-center py-4">Nenhuma conversão salva ainda</div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {history.map((entry) => (
                        <div
                          key={entry.id}
                          className="bg-stone-800 p-3 rounded border border-stone-600 cursor-pointer hover:bg-stone-750"
                          onClick={() => loadFromHistory(entry)}
                        >
                          <div className="text-xs text-stone-400 mb-1">
                            {new Date(entry.timestamp).toLocaleString()}
                          </div>
                          <div className="text-xs font-mono text-stone-300 whitespace-pre-wrap">{entry.preview}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="hidden">
              <canvas ref={canvasRef} width="300" height="300"></canvas>
              <canvas ref={processedCanvasRef} width="300" height="300"></canvas>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>

            <div className="flex gap-2 pt-4 border-t border-stone-700">
              <Button
                onClick={() => {
                  if (!asciiArt) {
                    setError("No ASCII art to copy")
                    return
                  }
                  const el = document.createElement("textarea")
                  el.value = asciiArt
                  document.body.appendChild(el)
                  el.select()
                  document.execCommand("copy")
                  document.body.removeChild(el)
                  alert("ASCII art copied to clipboard!")
                }}
                className="flex-1 bg-stone-700 hover:bg-stone-600 text-stone-200 border-stone-600"
                disabled={loading || !imageLoaded}
              >
                {sidebarNarrow ? "Copiar" : "Copiar ASCII"}
              </Button>

              <Button
                onClick={downloadAsciiArt}
                className="bg-stone-700 hover:bg-stone-600 text-stone-200 border-stone-600"
                title="Download como TXT"
                disabled={loading || !imageLoaded || !asciiArt}
              >
                <Download className="h-4 w-4" />
              </Button>

              <Button
                onClick={downloadAsciiAsImage}
                className="bg-stone-700 hover:bg-stone-600 text-stone-200 border-stone-600"
                title="Download como PNG"
                disabled={loading || !imageLoaded || !asciiArt}
              >
                <Camera className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
