import {
  AtSign,
  Bell,
  BookOpen,
  Bookmark,
  Calculator,
  Calendar,
  Camera,
  Car,
  CheckSquare,
  Clock,
  Cloud,
  Compass,
  CreditCard,
  Disc3,
  Download,
  FileText,
  Film,
  Flashlight,
  Folder,
  Gamepad2,
  Globe,
  Hash,
  Headphones,
  Heart,
  Image as ImageIcon,
  Mail,
  MapPin,
  MessageCircle,
  Mic,
  Music,
  Newspaper,
  Phone,
  Play,
  Radio,
  ScanLine,
  Send,
  Settings,
  Share2,
  Shield,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Terminal,
  Tv,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { AppIconName } from '../types';

interface AppGlyphProps {
  iconName: AppIconName;
  className?: string;
  strokeWidth?: number;
}

export function AppGlyph({
  iconName,
  className = 'w-5 h-5',
  strokeWidth = 1.9,
}: AppGlyphProps) {
  switch (iconName) {
    case 'camera':
      return <Camera className={className} strokeWidth={strokeWidth} />;
    case 'message':
      return <MessageCircle className={className} strokeWidth={strokeWidth} />;
    case 'phone':
      return <Phone className={className} strokeWidth={strokeWidth} />;
    case 'compass':
      return <Compass className={className} strokeWidth={strokeWidth} />;
    case 'music':
      return <Music className={className} strokeWidth={strokeWidth} />;
    case 'file-text':
      return <FileText className={className} strokeWidth={strokeWidth} />;
    case 'clock':
      return <Clock className={className} strokeWidth={strokeWidth} />;
    case 'image':
      return <ImageIcon className={className} strokeWidth={strokeWidth} />;
    case 'folder':
      return <Folder className={className} strokeWidth={strokeWidth} />;
    case 'calendar':
      return <Calendar className={className} strokeWidth={strokeWidth} />;
    case 'calculator':
      return <Calculator className={className} strokeWidth={strokeWidth} />;
    case 'map-pin':
      return <MapPin className={className} strokeWidth={strokeWidth} />;
    case 'mail':
      return <Mail className={className} strokeWidth={strokeWidth} />;
    case 'cloud':
      return <Cloud className={className} strokeWidth={strokeWidth} />;
    case 'play':
      return <Play className={className} strokeWidth={strokeWidth} />;
    case 'settings':
      return <Settings className={className} strokeWidth={strokeWidth} />;
    case 'mic':
      return <Mic className={className} strokeWidth={strokeWidth} />;
    case 'wallet':
      return <Wallet className={className} strokeWidth={strokeWidth} />;
    case 'globe':
      return <Globe className={className} strokeWidth={strokeWidth} />;
    case 'book':
      return <BookOpen className={className} strokeWidth={strokeWidth} />;
    case 'heart':
      return <Heart className={className} strokeWidth={strokeWidth} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} strokeWidth={strokeWidth} />;
    case 'terminal':
      return <Terminal className={className} strokeWidth={strokeWidth} />;
    case 'radio':
      return <Radio className={className} strokeWidth={strokeWidth} />;
    case 'flashlight':
      return <Flashlight className={className} strokeWidth={strokeWidth} />;
    case 'scan':
      return <ScanLine className={className} strokeWidth={strokeWidth} />;
    case 'download':
      return <Download className={className} strokeWidth={strokeWidth} />;
    case 'newspaper':
      return <Newspaper className={className} strokeWidth={strokeWidth} />;
    case 'check-square':
      return <CheckSquare className={className} strokeWidth={strokeWidth} />;
    case 'users':
      return <Users className={className} strokeWidth={strokeWidth} />;
    case 'headphones':
      return <Headphones className={className} strokeWidth={strokeWidth} />;
    case 'tv':
      return <Tv className={className} strokeWidth={strokeWidth} />;
    case 'gamepad':
      return <Gamepad2 className={className} strokeWidth={strokeWidth} />;
    case 'shield':
      return <Shield className={className} strokeWidth={strokeWidth} />;
    case 'bell':
      return <Bell className={className} strokeWidth={strokeWidth} />;
    case 'video':
      return <Video className={className} strokeWidth={strokeWidth} />;
    case 'send':
      return <Send className={className} strokeWidth={strokeWidth} />;
    case 'share':
      return <Share2 className={className} strokeWidth={strokeWidth} />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={strokeWidth} />;
    case 'car':
      return <Car className={className} strokeWidth={strokeWidth} />;
    case 'credit-card':
      return <CreditCard className={className} strokeWidth={strokeWidth} />;
    case 'bookmark':
      return <Bookmark className={className} strokeWidth={strokeWidth} />;
    case 'hash':
      return <Hash className={className} strokeWidth={strokeWidth} />;
    case 'at-sign':
      return <AtSign className={className} strokeWidth={strokeWidth} />;
    case 'film':
      return <Film className={className} strokeWidth={strokeWidth} />;
    case 'disc':
      return <Disc3 className={className} strokeWidth={strokeWidth} />;
    case 'smartphone':
    default:
      return <Smartphone className={className} strokeWidth={strokeWidth} />;
  }
}
