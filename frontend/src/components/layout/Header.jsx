import { useAuth } from '../../context/AuthContext';
import { Bell, Search, Plus } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

export const Header = ({ title, subtitle, onAddNew, addNewLabel, showSearch, onSearch }) => {
  const { user } = useAuth();

  return (
    <header className="header-glass px-6 py-4" data-testid="main-header">
      <div className="flex items-center justify-between gap-4">
        {/* Title Section */}
        <div className="flex-1 min-w-0 lg:ml-0 ml-12">
          <h1 className="text-2xl font-bold text-slate-900 font-['Outfit'] truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {/* Search */}
          {showSearch && (
            <div className="hidden md:block relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search..."
                className="pl-10 w-64 bg-slate-50 border-slate-200"
                onChange={(e) => onSearch?.(e.target.value)}
                data-testid="header-search-input"
              />
            </div>
          )}

          {/* Add New Button */}
          {onAddNew && (
            <Button 
              onClick={onAddNew}
              className="bg-primary hover:bg-primary/90 rounded-full"
              data-testid="add-new-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              {addNewLabel || 'Add New'}
            </Button>
          )}

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="relative"
                data-testid="notifications-button"
              >
                <Bell className="w-5 h-5 text-slate-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="p-4 text-center text-sm text-slate-500">
                No new notifications
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Menu (Mobile) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="lg:hidden"
                data-testid="user-menu-mobile"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-semibold text-sm">
                    {user?.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{user?.name}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>{user?.email}</DropdownMenuItem>
              <DropdownMenuItem>
                Role: {user?.role === 'admin' ? 'Admin' : 'User'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};
